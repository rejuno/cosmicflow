import { createHmac } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { clearDb, db, TEST_DATABASE_URL } from "./testDb.ts";

const SITE = "https://site.exemplo";
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.BETTER_AUTH_SECRET = "segredo-so-dos-testes-com-mais-de-32-letras";
process.env.ALLOWED_ORIGINS = SITE;
const { default: app } = await import("../../src/app.ts");
const { getDb } = await import("../../src/lib/db.ts");

const EMAIL = "marina@exemplo.com";
const PASSWORD = "estrela123";
const WRONG = "000000";

let ip = 0;
beforeEach(async () => {
  ip++;
  await clearDb();
});
afterAll(async () => {
  await db.$disconnect();
  await getDb().$disconnect();
});

const post = (path: string, body: object, cookie: string[] = []) =>
  request(app)
    .post(`/v1/auth/${path}`)
    .set("X-Forwarded-For", `198.51.100.${ip}`)
    .set("Origin", SITE)
    .set("Cookie", cookie)
    .send(body);
const get = (path: string, cookie: string[]) =>
  request(app).get(path).set("X-Forwarded-For", `198.51.100.${ip}`).set("Cookie", cookie);

// Só os cookies que o navegador guardaria: os apagados vêm com Max-Age=0
const cookiesOf = (res: request.Response) =>
  ((res.headers["set-cookie"] ?? []) as unknown as string[])
    .filter((c) => !/Max-Age=0/i.test(c))
    .map((c) => c.split(";")[0] ?? "");

// O que o aplicativo do celular faz (RFC 6238), escrito à parte para conferir a biblioteca
function appCode(uri: string, now = Date.now()): string {
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const secret = new URL(uri).searchParams.get("secret") ?? "";
  const bits = [...secret.replace(/=/g, "")]
    .map((letter) => letters.indexOf(letter).toString(2).padStart(5, "0"))
    .join("");
  const key = Buffer.from((bits.match(/.{8}/g) ?? []).map((byte) => parseInt(byte, 2)));
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(now / 30_000)));
  const hash = createHmac("sha1", key).update(counter).digest();
  const start = (hash.at(-1) ?? 0) & 15;
  return String((hash.readUInt32BE(start) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

const signIn = () => post("sign-in", { email: EMAIL, password: PASSWORD });

async function createPerson(role: "customer" | "guide" | "owner" = "owner") {
  const res = await post("sign-up", {
    name: "Marina Alves",
    birthDate: "1985-03-02",
    phone: "(61) 99999-0000",
    email: EMAIL,
    password: PASSWORD,
    acceptedTerms: true,
  });
  await db.user.update({ where: { id: res.body.user.id }, data: { role } });
  return cookiesOf(res);
}

async function activeOwner() {
  const first = await createPerson();
  const { uri, backupCodes } = (await post("two-factor/setup", { password: PASSWORD }, first)).body;
  const res = await post("two-factor/activate", { code: appCode(uri) }, first);
  expect(res.status).toBe(200);
  return { uri: uri as string, backupCodes: backupCodes as string[], cookie: cookiesOf(res) };
}

describe("ativar o código do celular", () => {
  it("sem ele, a dona não faz nada no sistema; com ele, faz", async () => {
    const before = await createPerson();
    const blocked = await get("/v1/team", before);
    expect(blocked.status).toBe(403);
    expect(blocked.body.error).toMatch(/código do celular/);

    const { uri, backupCodes } = (await post("two-factor/setup", { password: PASSWORD }, before))
      .body;
    expect(uri).toMatch(/^otpauth:\/\/totp\/Trilha%20Celeste/);
    expect(backupCodes).toHaveLength(10);
    // Mostrar o QR Code ainda não ativa
    expect((await get("/v1/team", before)).status).toBe(403);
    expect((await signIn()).body.user).toBeTruthy();

    const res = await post("two-factor/activate", { code: appCode(uri) }, before);
    expect(res.body.user.twoFactor).toBe(true);
    expect((await get("/v1/team", cookiesOf(res))).status).toBe(200);
  });

  it("desconecta quem tinha entrado antes só com a senha", async () => {
    const mine = await createPerson();
    const other = cookiesOf(await signIn());
    const { uri } = (await post("two-factor/setup", { password: PASSWORD }, mine)).body;
    const res = await post("two-factor/activate", { code: appCode(uri) }, mine);

    expect((await get("/v1/me", other)).status).toBe(401);
    expect((await get("/v1/me", cookiesOf(res))).status).toBe(200);
    expect(await db.session.count()).toBe(1);
  });

  it("pede a senha certa e o código certo", async () => {
    const cookie = await createPerson();
    const password = await post("two-factor/setup", { password: "errada" }, cookie);
    expect([password.status, Object.keys(password.body.details)]).toEqual([400, ["password"]]);

    const early = await post("two-factor/activate", { code: WRONG }, cookie);
    expect(early.status).toBe(409);
    await post("two-factor/setup", { password: PASSWORD }, cookie);
    const code = await post("two-factor/activate", { code: WRONG }, cookie);
    expect([code.status, Object.keys(code.body.details)]).toEqual([400, ["code"]]);
    expect((await get("/v1/me", cookie)).body.user.twoFactor).toBe(false);
  });

  it("no banco, o segredo e os códigos reserva ficam criptografados", async () => {
    const { uri, backupCodes } = await activeOwner();
    const saved = await db.twoFactor.findFirstOrThrow();
    expect(saved.secret).not.toContain(new URL(uri).searchParams.get("secret"));
    expect(saved.backupCodes).not.toContain(backupCodes[0]);
  });

  it.each(["customer", "guide"] as const)("%s não usa o código: 403", async (role) => {
    const cookie = await createPerson(role);
    expect((await post("two-factor/setup", { password: PASSWORD }, cookie)).status).toBe(403);
  });

  it("sem login, 401", async () => {
    for (const path of ["setup", "activate", "remove"]) {
      expect((await post(`two-factor/${path}`, {})).status).toBe(401);
    }
  });
});

describe("entrar com o código", () => {
  it("a senha certa sozinha não abre a conta", async () => {
    const { uri } = await activeOwner();
    const first = await signIn();
    expect(first.status).toBe(200);
    expect(first.body).toEqual({ needsCode: true });
    expect((await get("/v1/me", cookiesOf(first))).status).toBe(401);

    const second = await post("two-factor/verify", { code: appCode(uri) }, cookiesOf(first));
    expect(second.status).toBe(200);
    expect(second.body.user).toMatchObject({ role: "owner", twoFactor: true });
    expect((await get("/v1/team", cookiesOf(second))).status).toBe(200);
  });

  it("não aceita o código sem a senha, nem o mesmo pedido duas vezes", async () => {
    const { uri } = await activeOwner();
    expect((await post("two-factor/verify", { code: appCode(uri) })).status).toBe(401);
    const challenge = cookiesOf(await signIn());
    const code = appCode(uri);
    expect((await post("two-factor/verify", { code }, challenge)).status).toBe(200);
    expect((await post("two-factor/verify", { code }, challenge)).status).toBe(401);
  });

  it("uma sessão aberta não serve para testar códigos", async () => {
    const { uri, cookie } = await activeOwner();
    expect((await post("two-factor/verify", { code: appCode(uri) }, cookie)).status).toBe(401);
  });

  it("código velho não vale", async () => {
    const { uri } = await activeOwner();
    const old = appCode(uri, Date.now() - 5 * 60_000);
    const res = await post("two-factor/verify", { code: old }, cookiesOf(await signIn()));
    expect(res.status).toBe(401);
    expect(res.body.details.code).toMatch(/não confere/);
  });

  it("depois de 5 erros, volta para a senha; depois de 10 seguidos, espera", async () => {
    const { uri } = await activeOwner();
    const answers = [];
    for (let round = 0; round < 3; round++) {
      const challenge = cookiesOf(await signIn());
      for (let i = 0; i < 5; i++) {
        ip++; // de um endereço diferente a cada vez
        answers.push((await post("two-factor/verify", { code: WRONG }, challenge)).status);
      }
      if (round === 0) {
        const late = await post("two-factor/verify", { code: appCode(uri) }, challenge);
        expect([late.status, late.body.details]).toEqual([401, undefined]);
      }
    }
    expect(answers).toEqual([...Array(10).fill(401), ...Array(5).fill(429)]);
  });

  it("um código reserva entra uma vez só", async () => {
    const { backupCodes } = await activeOwner();
    const code = backupCodes[0];
    const enter = async () => post("two-factor/verify", { code }, cookiesOf(await signIn()));
    expect((await enter()).status).toBe(200);
    expect((await enter()).status).toBe(401);
  });

  it("quem perdeu o acesso não entra nem com o código certo", async () => {
    const { uri } = await activeOwner();
    const challenge = cookiesOf(await signIn());
    await db.user.updateMany({ data: { active: false } });
    const res = await post("two-factor/verify", { code: appCode(uri) }, challenge);
    expect(res.status).toBe(403);
    expect(await db.session.count()).toBe(1); // só a de antes, que também já não abre nada
  });
});

describe("trocar de celular", () => {
  it("pede a senha e um código, e deixa ativar de novo", async () => {
    const { uri, backupCodes, cookie } = await activeOwner();
    const wrong = await post(
      "two-factor/remove",
      { password: "errada", code: backupCodes[0] },
      cookie,
    );
    expect(Object.keys(wrong.body.details)).toEqual(["password"]);
    const bad = await post("two-factor/remove", { password: PASSWORD, code: WRONG }, cookie);
    expect(Object.keys(bad.body.details)).toEqual(["code"]);

    // A senha errada não gastou o código reserva
    const res = await post(
      "two-factor/remove",
      { password: PASSWORD, code: backupCodes[0] },
      cookie,
    );
    expect(res.status).toBe(200);
    const after = cookiesOf(res);
    expect((await get("/v1/team", after)).status).toBe(403);

    const again = await post("two-factor/setup", { password: PASSWORD }, after);
    expect(again.body.uri).not.toBe(uri);
  });

  it("com o código ativo, ninguém pede outro QR Code por cima", async () => {
    const { cookie } = await activeOwner();
    expect((await post("two-factor/setup", { password: PASSWORD }, cookie)).status).toBe(409);
  });

  it("depois de 10 erros, espera, mesmo trocando de endereço", async () => {
    const { cookie } = await activeOwner();
    const answers = [];
    for (let i = 0; i < 11; i++) {
      ip++;
      const res = await post("two-factor/remove", { password: PASSWORD, code: WRONG }, cookie);
      answers.push(res.status);
    }
    expect(answers).toEqual([...Array(10).fill(400), 429]);
  });
});
