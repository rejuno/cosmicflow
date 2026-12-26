/*
 * CONTAS: criar, entrar, sair e saber quem está pedindo. Não conhece o Express.
 * Cada função devolve também os cookies que o navegador precisa guardar ou apagar.
 */
import { isAPIError } from "better-auth/api";
import { getAuth } from "../lib/auth.ts";
// eslint-disable-next-line no-restricted-imports -- um e-mail é único entre todas as cópias
import { getDb } from "../lib/db.ts";
import { HttpError } from "../lib/errors.ts";
import { findDemo, MAIN_WORKSPACE, workspaceDb } from "../lib/workspaces.ts";
import type { Me, SignInBody, SignInResult, SignUpBody } from "../schemas/account.ts";

export interface WithCookies<T> {
  data: T;
  cookies: string[];
}

const EMAIL_TAKEN = "Esse e-mail já tem conta. Use Entrar";

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role?: string | null;
  emailVerified: boolean;
  twoFactorEnabled?: boolean | null;
}

export function toMe(user: AuthUser, demoUntil: Date | null = null): Me {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role as Me["role"],
    emailConfirmed: user.emailVerified,
    twoFactor: user.twoFactorEnabled === true,
    demoUntil: demoUntil && demoUntil.toISOString(),
  };
}

export const accessRemoved = () => new HttpError(403, "O acesso desta conta foi retirado");

const emailTaken = () => new HttpError(409, EMAIL_TAKEN, { email: EMAIL_TAKEN });

export async function signUp(body: SignUpBody, headers: Headers): Promise<WithCookies<Me>> {
  const { acceptedTerms, birthDate, ...rest } = body;
  try {
    const { response, headers: out } = await getAuth().api.signUpEmail({
      body: {
        ...rest,
        birthDate: new Date(birthDate),
        ...(acceptedTerms && { termsAcceptedAt: new Date() }),
      },
      headers,
      returnHeaders: true,
    });
    return { data: toMe(response.user), cookies: out.getSetCookie() };
  } catch (err) {
    if (!isAPIError(err)) throw err;
    if (err.body?.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") throw emailTaken();
    // Dois cliques ao mesmo tempo: os dois passam pela conferência, e o banco recusa o segundo
    const taken = await getDb().user.count({ where: { email: body.email } });
    if (taken) throw emailTaken();
    throw new Error(`Falha ao criar a conta: ${err.body?.code ?? "sem código"}`, { cause: err });
  }
}

export async function signIn(
  body: SignInBody,
  headers: Headers,
): Promise<WithCookies<SignInResult>> {
  try {
    const { response, headers: out } = await getAuth().api.signInEmail({
      body,
      headers,
      returnHeaders: true,
    });
    const cookies = out.getSetCookie();
    // A biblioteca troca a resposta quando falta o código, mas o tipo dela não conta isso
    if ("twoFactorRedirect" in response) return { data: { needsCode: true }, cookies };
    return { data: { user: toMe(response.user) }, cookies };
  } catch (err) {
    if (!isAPIError(err)) throw err;
    if (err.body?.code === "ACCESS_REMOVED") throw accessRemoved();
    // A mesma mensagem para e-mail que não existe e senha errada: não contamos quem é cliente
    if (err.statusCode === 401) throw new HttpError(401, "E-mail ou senha não conferem");
    throw err;
  }
}

export async function signOut(headers: Headers): Promise<string[]> {
  const { headers: out } = await getAuth().api.signOut({ headers, returnHeaders: true });
  return out.getSetCookie();
}

// Quem está pedindo, ou null. O papel e o acesso são lidos do banco a cada pedido
export async function findCurrentUser(
  headers: Headers,
): Promise<WithCookies<{ user: Me; workspaceId: string } | null>> {
  const { response, headers: out } = await getAuth().api.getSession({
    headers,
    returnHeaders: true,
  });
  const user = response?.user;
  const cookies = out.getSetCookie();
  const workspaceId = user?.workspaceId;
  if (!user?.active || !workspaceId) return { data: null, cookies };
  if (workspaceId === MAIN_WORKSPACE) return { data: { user: toMe(user), workspaceId }, cookies };
  // Uma demonstração vencida pode ainda não ter sido apagada, mas já não abre
  const demo = await findDemo(workspaceId);
  return { data: demo && { user: toMe(user, demo.expiresAt), workspaceId }, cookies };
}

export function listTeam(workspaceId: string) {
  return workspaceDb(workspaceId).user.findMany({
    select: { id: true, name: true, email: true, phone: true, role: true, active: true },
    where: { role: { in: ["guide", "owner"] } },
    orderBy: { name: "asc" },
  });
}
