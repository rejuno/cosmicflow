/*
 * LOGIN (Better Auth): cuida do hash da senha, da sessão e do cookie.
 * As rotas HTTP dele não são ligadas: só existem as nossas, em routes/account.ts.
 */
import { betterAuth, type BetterAuthPlugin } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { APIError, createAuthEndpoint } from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import { generateRandomString } from "better-auth/crypto";
import { twoFactor } from "better-auth/plugins";
import { z } from "zod";
import { getDb, type Db } from "./db.ts";
import { log } from "./log.ts";

const DAY_S = 24 * 60 * 60;
export const MIN_SECRET_LENGTH = 32;

// Campos que o cadastro grava, mas que nunca voltam junto com a sessão
const privateField = <T extends "string" | "boolean" | "date">(type: T) =>
  ({ type, required: false, returned: false }) as const;

// Abre a sessão de alguém sem senha. serverOnly: não vira rota, só o nosso código chama.
// Quem chama garante que a pessoa é de uma demonstração (services/demo.ts)
const demoSignIn = {
  id: "demo-sign-in",
  endpoints: {
    signInDemo: createAuthEndpoint.serverOnly(
      { method: "POST", body: z.object({ userId: z.string() }) },
      async (ctx) => {
        const { internalAdapter } = ctx.context;
        const user = await internalAdapter.findUserById(ctx.body.userId);
        if (!user) throw new APIError("NOT_FOUND");
        const session = await internalAdapter.createSession(user.id);
        await setSessionCookie(ctx, { session, user });
        return ctx.json({ ok: true });
      },
    ),
  },
} satisfies BetterAuthPlugin;

// Os links que chegam por e-mail. Cada um vale uma vez e por pouco tempo.
// O prefixo reset-password é o que o resetPassword da biblioteca procura
const LINKS = {
  password_reset: { prefix: "reset-password", minutes: 60 },
  email_confirmation: { prefix: "confirm-email", minutes: 24 * 60 },
  // Criar a primeira senha é igual a trocar: o mesmo prefixo, com um prazo maior
  team_invite: { prefix: "reset-password", minutes: 7 * 24 * 60 },
};
export type LinkKind = keyof typeof LINKS;

const emailLinks = {
  id: "email-links",
  endpoints: {
    // Só o carteiro chama, na hora de enviar: o código vai para o e-mail e para mais nenhum lugar
    createLinkCode: createAuthEndpoint.serverOnly(
      {
        method: "POST",
        body: z.object({
          userId: z.string(),
          kind: z.enum(["password_reset", "email_confirmation", "team_invite"]),
        }),
      },
      async (ctx) => {
        const { prefix, minutes } = LINKS[ctx.body.kind];
        const code = generateRandomString(32);
        await ctx.context.internalAdapter.createVerificationValue({
          identifier: `${prefix}:${code}`,
          value: ctx.body.userId,
          expiresAt: new Date(Date.now() + minutes * 60_000),
        });
        return ctx.json({ code });
      },
    ),
    confirmEmail: createAuthEndpoint.serverOnly(
      { method: "POST", body: z.object({ code: z.string() }) },
      async (ctx) => {
        const { internalAdapter } = ctx.context;
        const { prefix } = LINKS.email_confirmation;
        // Lê e apaga de uma vez: dois pedidos juntos não usam o mesmo código
        const link = await internalAdapter.consumeVerificationValue(`${prefix}:${ctx.body.code}`);
        if (!link) throw new APIError("BAD_REQUEST", { code: "INVALID_TOKEN" });
        await internalAdapter.updateUser(link.value, { emailVerified: true });
        return ctx.json({ ok: true });
      },
    ),
  },
} satisfies BetterAuthPlugin;

function createAuth(db: Db, secret: string) {
  return betterAuth({
    secret,
    // O primeiro endereço da lista é o do site
    baseURL: process.env.ALLOWED_ORIGINS?.split(",")[0]?.trim() || "http://localhost:5173",
    database: prismaAdapter(db, { provider: "postgresql", transaction: true }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      // Quem descobriu a senha antiga perde o acesso, em todos os navegadores
      revokeSessionsOnPasswordReset: true,
      onPasswordReset: async ({ user }) => {
        const invited = await db.user.count({
          where: { id: user.id, emailVerified: false, messages: { some: { kind: "team_invite" } } },
        });
        await db.$transaction([
          // Os outros links que a pessoa pediu deixam de valer
          db.verification.deleteMany({ where: { value: user.id } }),
          // Quem abriu o link provou que o e-mail é seu
          db.user.update({ where: { id: user.id }, data: { emailVerified: true } }),
          // Quem aceitou um convite criou a primeira senha: não há troca para avisar
          ...(invited
            ? []
            : [db.message.create({ data: { kind: "password_changed", userId: user.id } })]),
        ]);
      },
    },
    // No banco fica só o hash de cada código: quem ler a tabela não consegue usar os links
    verification: { storeIdentifier: "hashed" },
    // Sem cache no cookie: apagar a sessão no banco desconecta a pessoa na hora
    session: { expiresIn: 7 * DAY_S, updateAge: DAY_S },
    // Depois da senha certa, pede o código do celular. 5 tentativas por entrada, e 10 erros seguidos
    // travam o código da conta por 15 minutos
    plugins: [twoFactor({ issuer: "Trilha Celeste" }), demoSignIn, emailLinks],
    user: {
      additionalFields: {
        // input: false → ninguém escolhe o próprio papel nem reativa o próprio acesso
        role: { type: "string", required: false, input: false },
        active: { type: "boolean", required: false, input: false },
        workspaceId: { type: "string", required: false, input: false },
        phone: privateField("string"),
        birthDate: privateField("date"),
        city: privateField("string"),
        emergencyContactName: privateField("string"),
        emergencyContactPhone: privateField("string"),
        notifyByEmail: privateField("boolean"),
        notifyByWhatsapp: privateField("boolean"),
        termsAcceptedAt: privateField("date"),
      },
    },
    databaseHooks: {
      session: {
        create: {
          // Só chega aqui quem acertou a senha: a mensagem não revela nada a um estranho
          before: async ({ userId }) => {
            const user = await db.user.findUnique({
              where: { id: userId },
              select: { active: true },
            });
            if (user?.active === false) {
              throw new APIError("FORBIDDEN", { code: "ACCESS_REMOVED" });
            }
          },
        },
      },
    },
    advanced: {
      cookiePrefix: "trilha",
      useSecureCookies: process.env.NODE_ENV === "production",
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
      database: { generateId: false }, // quem cria os ids é o PostgreSQL
      ipAddress: { disableIpTracking: true }, // não guardamos o IP de ninguém
    },
    rateLimit: { enabled: false }, // o limite é nosso: middlewares/accountLimits.ts
    telemetry: { enabled: false },
    // Os avisos da biblioteca podem trazer dados da pessoa: no registro, só a frase e o código
    logger: {
      level: "error",
      log: (_level, message, ...details: unknown[]) => {
        const codes = details.map((d) => (d as { code?: unknown } | null)?.code).filter(Boolean);
        log.error("Login:", message, ...codes);
      },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;

let auth: Auth | undefined;

// Só monta no primeiro uso: sem o segredo, o login não funciona, mas o resto do site abre
export function getAuth(): Auth {
  if (!auth) {
    const secret = process.env.BETTER_AUTH_SECRET ?? "";
    if (secret.length < MIN_SECRET_LENGTH) {
      throw new Error("BETTER_AUTH_SECRET falta ou é curta demais. Rode: npm run check");
    }
    auth = createAuth(getDb(), secret);
  }
  return auth;
}
