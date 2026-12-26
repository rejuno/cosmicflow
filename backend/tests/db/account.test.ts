import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDb, db, TEST_DATABASE_URL } from "./testDb.ts";

const SITE = "https://site.exemplo";
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.BETTER_AUTH_SECRET = "segredo-so-dos-testes-com-mais-de-32-letras";
process.env.ALLOWED_ORIGINS = SITE;
const { default: app } = await import("../../src/app.ts");
const { getDb } = await import("../../src/lib/db.ts");

const ANA = {
  name: "Ana Lima",
  birthDate: "1990-05-10",
  phone: "(61) 99999-0000",
  email: "Ana@Exemplo.com",
  password: "estrela123",
  acceptedTerms: true,
};

// Cada teste é um visitante diferente: assim o limite de um não atrapalha o outro
let ip = 0;
beforeEach(async () => {
  ip++;
  await clearDb();
});
afterAll(async () => {
  await db.$disconnect();
  await getDb().$disconnect();
});

const send = (method: "get" | "post", path: string, cookie: string[] = []) => {
  const pending = method === "get" ? request(app).get(path) : request(app).post(path);
  return pending
    .set("X-Forwarded-For", `203.0.113.${ip}`)
    .set("Origin", SITE)
    .set("Cookie", cookie);
};

const cookiesOf = (res: request.Response) =>
  ((res.headers["set-cookie"] ?? []) as unknown as string[]).map((c) => c.split(";")[0] ?? "");

const signUp = (changes = {}) => send("post", "/v1/auth/sign-up").send({ ...ANA, ...changes });
const signIn = (email: string, password: string) =>
  send("post", "/v1/auth/sign-in").send({ email, password });

// Cria a conta e muda o papel direto no banco, como só quem cuida do sistema consegue
async function enterAs(role: "customer" | "guide" | "owner") {
  const res = await signUp({ email: `${role}@exemplo.com` });
  // A dona já com o código do celular ativo. O caminho para ativar está em twoFactor.test.ts
  const data = { role, twoFactorEnabled: role === "owner" };
  await db.user.update({ where: { id: res.body.user.id }, data });
  return { id: res.body.user.id as string, cookie: cookiesOf(res) };
}

describe("criar conta", () => {
  it("cria a conta de cliente e já entra", async () => {
    const res = await signUp();

    expect(res.status).toBe(201);
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: "Ana Lima",
      email: "ana@exemplo.com",
      role: "customer",
      twoFactor: false,
      demoUntil: null,
      emailConfirmed: false,
    });
    const me = await send("get", "/v1/me", cookiesOf(res));
    expect(me.body.user.email).toBe("ana@exemplo.com");

    const saved = await db.user.findUniqueOrThrow({ where: { email: "ana@exemplo.com" } });
    expect(saved.birthDate?.toISOString().slice(0, 10)).toBe("1990-05-10");
    expect(saved.phone).toBe("(61) 99999-0000");
    expect(saved.termsAcceptedAt).toBeInstanceOf(Date);
  });

  it("o cookie não pode ser lido por script nem enviado por outro site", async () => {
    const [cookie] = (await signUp()).headers["set-cookie"] as unknown as string[];
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it("no banco fica só o hash da senha, e nenhum IP", async () => {
    await signUp();
    const account = await db.account.findFirstOrThrow();
    expect(account.password).toBeTruthy();
    expect(account.password).not.toContain(ANA.password);
    expect((await db.session.findFirstOrThrow()).ipAddress || null).toBeNull();
  });

  it("ninguém escolhe o próprio papel", async () => {
    const res = await signUp({ role: "owner", active: true });
    expect(res.body.user.role).toBe("customer");
    expect((await db.user.findFirstOrThrow()).role).toBe("customer");
  });

  it("mostra todos os erros juntos, cada um no seu campo", async () => {
    const res = await send("post", "/v1/auth/sign-up").send({
      ...ANA,
      name: "Ana",
      email: "ana",
      password: "curta",
      emergencyContactName: "Rui",
    });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.details).sort()).toEqual([
      "email",
      "emergencyContactPhone",
      "name",
      "password",
    ]);
    expect(await db.user.count()).toBe(0);
  });

  it("recusa menor de 18 anos e quem não aceitou as regras", async () => {
    const born = `${new Date().getFullYear() - 17}-01-01`;
    const res = await signUp({ birthDate: born, acceptedTerms: false });
    expect(res.body.details).toEqual({
      birthDate: expect.stringContaining("18 anos"),
      acceptedTerms: expect.stringContaining("aceitar"),
    });
  });

  it("recusa e-mail que já tem conta, mesmo com outras maiúsculas e com dois cliques juntos", async () => {
    const both = await Promise.all([signUp(), signUp({ email: "ANA@exemplo.com" })]);
    expect(both.map((r) => r.status).sort()).toEqual([201, 409]);
    expect((await signUp()).body.details.email).toMatch(/já tem conta/);
    expect(await db.user.count()).toBe(1);
    expect(await db.account.count()).toBe(1);
  });

  it("não escreve dados da pessoa no registro", async () => {
    const spies = (["log", "info", "warn", "error"] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => {}),
    );
    await Promise.all([signUp(), signUp()]);
    await signIn("ana@exemplo.com", "errada");
    await signIn("ninguem@exemplo.com", "errada");
    const lines = JSON.stringify(spies.flatMap((s) => s.mock.calls));
    spies.forEach((s) => s.mockRestore());
    expect(lines).not.toMatch(/exemplo\.com|estrela123|Ana Lima/i);
  });
});

describe("entrar e sair", () => {
  it("entra com a senha certa", async () => {
    await signUp();
    const res = await signIn("ana@exemplo.com", ANA.password);
    expect(res.status).toBe(200);
    expect((await send("get", "/v1/me", cookiesOf(res))).status).toBe(200);
  });

  it("dá a mesma resposta para senha errada e e-mail que não existe", async () => {
    await signUp();
    const wrong = await signIn("ana@exemplo.com", "errada");
    const unknown = await signIn("ninguem@exemplo.com", "errada");
    expect(wrong.status).toBe(401);
    expect([unknown.status, unknown.body]).toEqual([wrong.status, wrong.body]);
  });

  it("sair desconecta de verdade: o cookie antigo não vale mais", async () => {
    const cookie = cookiesOf(await signUp());
    expect((await send("post", "/v1/auth/sign-out", cookie)).status).toBe(204);
    expect((await send("get", "/v1/me", cookie)).status).toBe(401);
    expect(await db.session.count()).toBe(0);
  });

  it("cookie inventado não entra", async () => {
    const res = await send("get", "/v1/me", ["trilha.session_token=inventado.assinatura"]);
    expect(res.status).toBe(401);
  });

  it("depois de 10 erros na mesma conta, espera, mesmo trocando de endereço", async () => {
    const attempts = [];
    for (let i = 0; i < 11; i++) {
      ip++;
      attempts.push((await signIn("alvo@exemplo.com", "errada")).status);
    }
    expect(attempts.slice(0, 10)).toEqual(Array(10).fill(401));
    expect(attempts[10]).toBe(429);
  });

  it("recusa um pedido que vem de outro site", async () => {
    const res = await signUp().set("Origin", "https://site-falso.exemplo");
    expect(res.status).toBe(403);
    expect(await db.user.count()).toBe(0);
  });

  it("nenhuma resposta de conta fica guardada no caminho", async () => {
    const { cookie } = await enterAs("customer");
    const res = await send("get", "/v1/me", cookie);
    expect(res.headers["cache-control"]).toBe("private, no-store");
  });
});

describe("cada papel só faz o que pode", () => {
  it("sem login, 401", async () => {
    expect((await send("get", "/v1/me")).status).toBe(401);
    expect((await send("get", "/v1/team")).status).toBe(401);
  });

  it.each(["customer", "guide"] as const)("%s não vê a equipe: 403", async (role) => {
    const { cookie } = await enterAs(role);
    const res = await send("get", "/v1/team", cookie);
    expect(res.status).toBe(403);
    expect(res.body.data).toBeUndefined();
  });

  it("a dona vê a equipe, sem os clientes", async () => {
    await enterAs("customer");
    const { cookie } = await enterAs("owner");
    const res = await send("get", "/v1/team", cookie);
    expect(res.status).toBe(200);
    expect(res.body.data.map((p: { role: string }) => p.role)).toEqual(["owner"]);
  });

  it("mudar o papel vale na hora, sem entrar de novo", async () => {
    const { id, cookie } = await enterAs("owner");
    await db.user.update({ where: { id }, data: { role: "guide" } });
    expect((await send("get", "/v1/team", cookie)).status).toBe(403);
  });

  it("quem perdeu o acesso cai na hora e não entra mais", async () => {
    const { id, cookie } = await enterAs("guide");
    await db.user.update({ where: { id }, data: { active: false } });
    expect((await send("get", "/v1/me", cookie)).status).toBe(401);

    const back = await signIn("guide@exemplo.com", ANA.password);
    expect(back.status).toBe(403);
    expect(back.headers["set-cookie"]).toBeUndefined();
  });
});
