import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { seed } from "../../prisma/seed.ts";
import { clearDb, db, TEST_DATABASE_URL } from "./testDb.ts";

const SITE = "https://site.exemplo";
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.BETTER_AUTH_SECRET = "segredo-so-dos-testes-com-mais-de-32-letras";
process.env.ALLOWED_ORIGINS = SITE;
const { default: app } = await import("../../src/app.ts");
const { getDb } = await import("../../src/lib/db.ts");
const { startCourier } = await import("../../src/services/courier.ts");
type Email = import("../../src/services/courier.ts").Email;

const OLD = "estrela123";
const NEW = "cometa4567";
const HOUR = 60 * 60 * 1000;

let ip = 0;
let inbox: Email[] = [];
let EMAIL = ""; // um por teste: o limite de pedidos é por e-mail
beforeEach(async () => {
  ip++;
  EMAIL = `ana${ip}@exemplo.com`;
  await settle();
  await clearDb();
  await db.verification.deleteMany();
  inbox = [];
  startCourier(async (email) => void inbox.push(email));
});
afterAll(async () => {
  startCourier(null);
  await db.$disconnect();
  await getDb().$disconnect();
});

// O carteiro pode levar um segundo: o relógio do banco e o do Node não são idênticos
const settle = () =>
  vi.waitFor(async () => expect(await db.message.count({ where: { status: "pending" } })).toBe(0), {
    timeout: 5000,
  });

const post = (path: string, body: object = {}, cookie: string[] = []) =>
  request(app)
    .post(`/v1/${path}`)
    .set("X-Forwarded-For", `198.18.0.${ip}`)
    .set("Origin", SITE)
    .set("Cookie", cookie)
    .send(body);
const me = (cookie: string[]) =>
  request(app).get("/v1/me").set("X-Forwarded-For", `198.18.0.${ip}`).set("Cookie", cookie);
const cookiesOf = (res: request.Response) =>
  ((res.headers["set-cookie"] ?? []) as unknown as string[]).map((c) => c.split(";")[0] ?? "");

async function signUp(email = EMAIL) {
  const res = await post("auth/sign-up", {
    name: "Ana Teste",
    birthDate: "1990-05-10",
    phone: "(61) 99999-0000",
    email,
    password: OLD,
    acceptedTerms: true,
  });
  await settle();
  return { id: res.body.user.id as string, cookie: cookiesOf(res) };
}
const signIn = (password: string, email = EMAIL) => post("auth/sign-in", { email, password });
const forgot = (email = EMAIL) => post("auth/forgot-password", { email });
const reset = (code: string, password = NEW) => post("auth/reset-password", { code, password });

// O que a pessoa faria: abrir a caixa de entrada e clicar no link mais novo daquele assunto
async function codeFrom(subject: RegExp) {
  await settle();
  const email = inbox.findLast((item) => subject.test(item.subject));
  return /#codigo=([\w-]+)/.exec(email?.text ?? "")?.[1] ?? "";
}
const PASSWORD_LINK = /Crie outra senha/;
const CONFIRM_LINK = /Confirme/;

describe("esqueci minha senha", () => {
  it("o link troca a senha, desconecta todo mundo e avisa a pessoa", async () => {
    const { cookie } = await signUp();
    expect((await forgot(EMAIL.toUpperCase())).body).toEqual({ canSend: true });
    expect((await reset(await codeFrom(PASSWORD_LINK))).status).toBe(204);

    expect((await me(cookie)).status).toBe(401);
    expect((await signIn(OLD)).status).toBe(401);
    expect((await signIn(NEW)).status).toBe(200);
    await settle();
    expect(inbox.at(-1)).toMatchObject({ to: EMAIL, subject: "Sua senha foi trocada" });
  });

  it("vale uma vez só, mesmo com dois pedidos juntos, e derruba os outros links", async () => {
    await signUp();
    await forgot();
    const first = await codeFrom(PASSWORD_LINK);
    await forgot();
    const second = await codeFrom(PASSWORD_LINK);
    expect(second).not.toBe(first);

    const both = await Promise.all([reset(first, "cometa1111"), reset(first, "cometa2222")]);
    expect(both.map((r) => r.status).sort()).toEqual([204, 400]);
    expect((await reset(first)).status).toBe(400);
    expect((await reset(second)).status).toBe(400);
  });

  it("vence depois de uma hora", async () => {
    await signUp();
    await forgot();
    const code = await codeFrom(PASSWORD_LINK);
    const link = await db.verification.findFirstOrThrow({ orderBy: { createdAt: "desc" } });
    const left = link.expiresAt.getTime() - Date.now();
    expect(left).toBeGreaterThan(0.95 * HOUR);
    expect(left).toBeLessThanOrEqual(HOUR);

    await db.verification.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    const res = await reset(code);
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/prazo/);
    expect((await signIn(OLD)).status).toBe(200);
  });

  it("com ou sem conta, a resposta é a mesma, e nada sai para quem não existe", async () => {
    await signUp();
    inbox = [];
    const [known, unknown] = [await forgot(), await forgot("ninguem@exemplo.com")];
    expect([unknown.status, unknown.body]).toEqual([known.status, known.body]);
    await settle();
    expect(inbox.map(({ to }) => to)).toEqual([EMAIL]);
  });

  it("quem ler o banco não consegue usar o link", async () => {
    await signUp();
    await forgot();
    const code = await codeFrom(PASSWORD_LINK);
    const everything = JSON.stringify([
      await db.verification.findMany(),
      await db.message.findMany(),
    ]);
    expect(everything).not.toContain(code);
    for (const { identifier } of await db.verification.findMany()) {
      expect((await reset(identifier.slice(0, 32).padEnd(32, "x"))).status).toBe(400);
    }
  });

  it("senha fraca é recusada, e o link continua valendo", async () => {
    await signUp();
    await forgot();
    const code = await codeFrom(PASSWORD_LINK);
    expect((await reset(code, "curta")).body.details).toHaveProperty("password");
    expect((await reset(code)).status).toBe(204);
  });

  it("não envia para quem perdeu o acesso, nem para as pessoas da demonstração", async () => {
    const { id } = await signUp();
    await db.user.update({ where: { id }, data: { active: false } });
    await seed(db);
    await post("auth/demo", { role: "customer" });
    const demo = await db.user.findFirstOrThrow({
      where: { workspace: { expiresAt: { not: null } } },
    });
    inbox = [];
    expect((await forgot()).status).toBe(202);
    expect((await forgot(demo.email)).status).toBe(202);
    await settle();
    expect(inbox).toEqual([]);
  });

  it("trocar a senha não dispensa o código do celular da dona", async () => {
    const { id, cookie } = await signUp();
    await db.user.update({ where: { id }, data: { role: "owner" } });
    await post("auth/two-factor/setup", { password: OLD }, cookie);
    await db.twoFactor.updateMany({ data: { verified: true } });
    await db.user.update({ where: { id }, data: { twoFactorEnabled: true } });

    await forgot();
    const changed = await reset(await codeFrom(PASSWORD_LINK));
    expect(changed.headers["set-cookie"]).toBeUndefined();
    expect((await signIn(NEW)).body).toEqual({ needsCode: true });
  });

  it("no sexto pedido para o mesmo e-mail, espera, mesmo trocando de endereço", async () => {
    const statuses = [];
    for (let i = 0; i < 6; i++) {
      ip++;
      statuses.push((await forgot("alvo@exemplo.com")).status);
    }
    expect(statuses).toEqual([202, 202, 202, 202, 202, 429]);
  });

  it("sem serviço de e-mail, avisa e não guarda pedido nenhum", async () => {
    const { cookie } = await signUp();
    const before = await db.message.count();
    startCourier(null);
    expect((await forgot()).body).toEqual({ canSend: false });
    expect((await post("me/confirmation", {}, cookie)).body).toEqual({ canSend: false });
    expect(await db.message.count()).toBe(before);
  });
});

describe("confirmar o e-mail", () => {
  it("o link chega ao criar a conta, e confirma uma vez", async () => {
    const { cookie } = await signUp();
    expect((await me(cookie)).body.user.emailConfirmed).toBe(false);
    const code = await codeFrom(CONFIRM_LINK);

    expect((await post("auth/confirm-email", { code })).status).toBe(204);
    expect((await me(cookie)).body.user.emailConfirmed).toBe(true);
    expect((await post("auth/confirm-email", { code })).status).toBe(400);
    expect((await post("me/confirmation", {}, cookie)).status).toBe(409);
  });

  it("o link de confirmar não troca a senha, e o da senha não serve para confirmar", async () => {
    await signUp();
    await forgot();
    const [confirm, password] = [await codeFrom(CONFIRM_LINK), await codeFrom(PASSWORD_LINK)];
    expect((await reset(confirm)).status).toBe(400);
    expect((await post("auth/confirm-email", { code: password })).status).toBe(400);
    expect((await signIn(OLD)).status).toBe(200);
  });

  it("pedir outro exige login; e nenhum link aparece na tela Mensagens", async () => {
    const { cookie } = await signUp();
    expect((await post("me/confirmation")).status).toBe(401);
    expect((await post("me/confirmation", {}, cookie)).body).toEqual({ canSend: true });
    await forgot();
    await settle();
    expect(inbox).toHaveLength(3);
    const list = await request(app).get("/v1/messages").set("Cookie", cookie);
    expect(list.body).toEqual({ data: [] });
  });
});

it("o banco recusa uma mensagem de reserva sem reserva", async () => {
  const { id } = await signUp();
  await expect(
    db.message.create({ data: { kind: "booking_confirmed", userId: id } }),
  ).rejects.toThrow(/booking_matches_kind/);
});
