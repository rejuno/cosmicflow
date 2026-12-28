// VER, CORRIGIR, BAIXAR E APAGAR OS PRÓPRIOS DADOS, e a limpeza pelo prazo
import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { seed } from "../../prisma/seed.ts";
import { clearDb, db, TEST_DATABASE_URL } from "./testDb.ts";

const SITE = "https://site.exemplo";
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.BETTER_AUTH_SECRET = "segredo-so-dos-testes-com-mais-de-32-letras";
process.env.ALLOWED_ORIGINS = SITE;
const { default: app } = await import("../../src/app.ts");
const { getDb } = await import("../../src/lib/db.ts");
const { addDays, agencyToday } = await import("../../src/domain/agencyDay.ts");
const { createBooking } = await import("../../src/lib/bookings.ts");
const { erasePerson } = await import("../../src/lib/privacy.ts");
const { MAIN_WORKSPACE } = await import("../../src/lib/workspaces.ts");
const { cleanOldData } = await import("../../src/services/privacy.ts");
const { createOwner } = await import("../../scripts/create-owner.ts");

const PASSWORD = "estrela123";
const TODAY = agencyToday(new Date());

let ip = 0;
beforeEach(async () => {
  ip++;
  await clearDb();
});
afterEach(() => vi.unstubAllEnvs());
afterAll(async () => {
  await db.$disconnect();
  await getDb().$disconnect();
});

const send = (method: "get" | "post" | "put", path: string, cookie: string[] = []) => {
  const agent = request(app);
  return agent[method](path)
    .set("X-Forwarded-For", `203.0.113.${ip}`)
    .set("Origin", SITE)
    .set("Cookie", cookie);
};
const cookiesOf = (res: request.Response) =>
  ((res.headers["set-cookie"] ?? []) as unknown as string[]).map((c) => c.split(";")[0] ?? "");

async function person(email = "ana@exemplo.com") {
  const res = await send("post", "/v1/auth/sign-up").send({
    name: "Ana Lima",
    birthDate: "1990-05-10",
    phone: "(61) 99999-0000",
    city: "Brasília",
    email,
    password: PASSWORD,
    emergencyContactName: "Rui Lima",
    emergencyContactPhone: "(61) 98888-0000",
    acceptedTerms: true,
  });
  return { id: res.body.user.id as string, cookie: cookiesOf(res) };
}

// Uma noite daqui a "days" dias. Negativo: já passou
async function night(days: number) {
  await seed(db);
  const tour = await db.tour.findFirstOrThrow({ where: { slug: "observacao" } });
  const guide = await db.user.create({
    data: { name: "Guia Teste", email: `guia${randomUUID()}@exemplo.com`, role: "guide" },
  });
  const date = addDays(TODAY, days);
  await db.night.deleteMany({ where: { tourId: tour.id, nightDate: new Date(date) } });
  return db.night.create({
    data: {
      tourId: tour.id,
      guideId: guide.id,
      nightDate: new Date(date),
      startsAt: new Date(`${date}T20:30:00-03:00`),
      seats: 10,
    },
  });
}

async function booking(customerId: string, days: number, changes = {}) {
  const { id: nightId } = await night(days);
  return db.booking.create({
    data: {
      nightId,
      customerId,
      people: 2,
      unitPriceCents: 18000,
      idempotencyKey: randomUUID(),
      guideNote: "A Bia usa cadeira de rodas",
      travelers: {
        create: [
          { position: 0, name: "Ana Lima" },
          { position: 1, name: "Bia Lima" },
        ],
      },
      ...changes,
    },
  });
}

const PROFILE = {
  name: "Ana Souza Lima",
  phone: "(61) 97777-0000",
  birthDate: "1990-05-11",
  city: null,
  emergencyContactName: null,
  emergencyContactPhone: null,
  notifyByEmail: false,
  notifyByWhatsapp: true,
};
const ROUTES = [
  ["get", "/v1/me/profile"],
  ["put", "/v1/me/profile"],
  ["get", "/v1/me/data"],
  ["post", "/v1/me/erase"],
] as const;

describe("quem pode", () => {
  it.each(ROUTES)("%s %s: sem login, 401", async (method, path) => {
    expect((await send(method, path)).status).toBe(401);
  });

  it("a equipe baixa os próprios dados, mas não muda nem apaga a conta por aqui", async () => {
    const { id, cookie } = await person();
    await db.user.update({ where: { id }, data: { role: "guide" } });
    expect((await send("get", "/v1/me/profile", cookie)).status).toBe(403);
    expect((await send("put", "/v1/me/profile", cookie).send(PROFILE)).status).toBe(403);
    expect((await send("post", "/v1/me/erase", cookie).send({ password: PASSWORD })).status).toBe(
      403,
    );
    const file = await send("get", "/v1/me/data", cookie);
    expect(file.body.trabalho).toEqual({ folgas: [], pedidos_de_troca: [], relatorios: [] });
  });
});

describe("corrigir", () => {
  it("muda o que a pessoa escreveu, e null retira o que é opcional", async () => {
    const { id, cookie } = await person();
    const before = await send("get", "/v1/me/profile", cookie);
    expect(before.body).toMatchObject({
      birthDate: "1990-05-10",
      emergencyContactName: "Rui Lima",
    });

    const saved = await send("put", "/v1/me/profile", cookie).send(PROFILE);
    expect(saved.body).toEqual({ ...PROFILE, email: "ana@exemplo.com" });
    expect((await db.user.findUniqueOrThrow({ where: { id } })).emergencyContactName).toBeNull();
  });

  it("ignora o papel e o e-mail, e mostra o erro de cada campo", async () => {
    const { id, cookie } = await person();
    const put = (body: object) => send("put", "/v1/me/profile", cookie).send(body);
    await put({ ...PROFILE, role: "owner", email: "outra@exemplo.com" });
    const user = await db.user.findUniqueOrThrow({ where: { id } });
    expect(user).toMatchObject({ role: "customer", email: "ana@exemplo.com" });

    const wrong = await put({ ...PROFILE, name: "Ana", emergencyContactPhone: "(61) 98888-0000" });
    expect(wrong.status).toBe(400);
    expect(Object.keys(wrong.body.details)).toContain("name");
    const alone = await put({ ...PROFILE, emergencyContactName: "Rui Lima" });
    expect(alone.body.details).toEqual({ emergencyContactPhone: "Escreva o telefone com DDD" });
  });
});

describe("baixar", () => {
  it("traz tudo da pessoa, e nada de segredo nem de outra pessoa", async () => {
    const ana = await person();
    const rui = await person("rui@exemplo.com");
    await booking(ana.id, -10);
    await booking(rui.id, -20, { guideNote: "Recado do Rui" });
    const res = await send("get", "/v1/me/data", ana.cookie);

    expect(res.status).toBe(200);
    expect(res.headers["content-disposition"]).toMatch(/attachment.*\.json/);
    expect(res.headers["cache-control"]).toContain("no-store");
    expect(res.body.conta).toMatchObject({ nome: "Ana Lima", data_de_nascimento: "1990-05-10" });
    expect(res.body.reservas).toHaveLength(1);
    expect(res.body.reservas[0]).toMatchObject({
      quem_vai: ["Ana Lima", "Bia Lima"],
      recado_para_o_guia: "A Bia usa cadeira de rodas",
      preco_por_pessoa_em_reais: 180,
    });
    const { password } = await db.account.findFirstOrThrow({ where: { userId: ana.id } });
    const { token } = await db.session.findFirstOrThrow({ where: { userId: ana.id } });
    for (const secret of [password!, token, "Recado do Rui", "rui@exemplo.com"]) {
      expect(res.text).not.toContain(secret);
    }
  });
});

describe("apagar a conta", () => {
  const erase = (cookie: string[], password = PASSWORD) =>
    send("post", "/v1/me/erase", cookie).send({ password });

  it("a pessoa some, e a reserva paga continua no caixa, sem dizer de quem era", async () => {
    const { id, cookie } = await person();
    const { id: bookingId } = await booking(id, -10);
    await db.payment.create({
      data: { bookingId, amountCents: 36000, method: "pix", receivedBy: id },
    });
    await db.message.create({ data: { kind: "booking_confirmed", userId: id, bookingId } });
    await db.verification.create({
      data: { identifier: "x", value: id, expiresAt: new Date(Date.now() + 60_000) },
    });

    expect((await erase(cookie)).status).toBe(204);

    const user = await db.user.findUniqueOrThrow({ where: { id } });
    expect(user).toMatchObject({ name: "Conta apagada", phone: null, birthDate: null, city: null });
    expect(user.searchText).not.toMatch(/ana|lima|99999/);
    expect(user.erasedAt).toBeInstanceOf(Date);
    const left = {
      sessions: await db.session.count(),
      accounts: await db.account.count(),
      messages: await db.message.count(),
      codes: await db.verification.count({ where: { value: id } }),
      travelers: await db.traveler.count(),
    };
    expect(left).toEqual({ sessions: 0, accounts: 0, messages: 0, codes: 0, travelers: 0 });
    expect(await db.booking.findUniqueOrThrow({ where: { id: bookingId } })).toMatchObject({
      paid: true,
      guideNote: null,
    });
    expect((await send("get", "/v1/me", cookie)).status).toBe(401);
    // O e-mail ficou livre, e a conta nova não herda nada
    const again = await person();
    expect((await send("get", "/v1/bookings", again.cookie)).body.data).toEqual([]);
  });

  it("a senha errada não apaga nada", async () => {
    const { id, cookie } = await person();
    const res = await erase(cookie, "errada123");
    expect(res.status).toBe(400);
    expect(res.body.details).toEqual({ password: "A senha não confere" });
    expect((await db.user.findUniqueOrThrow({ where: { id } })).name).toBe("Ana Lima");
  });

  it("com uma viagem pela frente, explica o que fazer e não apaga", async () => {
    const { id, cookie } = await person();
    const trip = await booking(id, 10);
    const res = await erase(cookie);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/viagem pela frente/);
    await db.booking.update({
      where: { id: trip.id },
      data: { status: "cancelled", cancelledAt: new Date(), cancelReason: "customer" },
    });
    expect((await erase(cookie)).status).toBe(204);
  });

  it("reservar e apagar juntos: nunca sobra uma viagem marcada em uma conta apagada", async () => {
    const { id: nightId } = await night(10);
    for (let i = 0; i < 8; i++) {
      const { id: customerId } = await db.user.create({
        data: { name: "Pessoa Teste", email: `p${i}@exemplo.com` },
      });
      const [booked, erased] = await Promise.all([
        createBooking({
          workspaceId: MAIN_WORKSPACE,
          customerId,
          nightId,
          people: 1,
          idempotencyKey: randomUUID(),
        }),
        erasePerson(MAIN_WORKSPACE, customerId, new Date()),
      ]);
      expect(erased).toBe(booked.status === "refused");
    }
  });

  it("na demonstração, explica que a conta some sozinha", async () => {
    await seed(db);
    const demo = await send("post", "/v1/auth/demo").send({ role: "customer" });
    const res = await erase(cookiesOf(demo), "qualquer1");
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/demonstração/);
  });

  it("o banco recusa uma conta apagada que ainda diz de quem era", async () => {
    const { id } = await person();
    await expect(
      db.user.update({ where: { id }, data: { erasedAt: new Date(), active: false } }),
    ).rejects.toThrow(/users_erased_is_empty/);
  });

  it("some da lista de clientes da dona", async () => {
    const boss = await person("dona@exemplo.com");
    await db.user.update({
      where: { id: boss.id },
      data: { role: "owner", twoFactorEnabled: true },
    });
    const { id, cookie } = await person();
    await erase(cookie);
    expect((await send("get", "/v1/agenda/customers", boss.cookie)).body.total).toBe(0);
    expect((await send("get", `/v1/agenda/customers/${id}`, boss.cookie)).status).toBe(404);
  });
});

describe("a limpeza pelo prazo", () => {
  it("apaga os nomes e o recado depois de 180 dias, e nunca a reserva", async () => {
    const { id } = await person();
    const old = await booking(id, -181);
    const recent = await booking(id, -179);
    await cleanOldData();
    expect(await db.traveler.count({ where: { bookingId: old.id } })).toBe(0);
    expect(await db.traveler.count({ where: { bookingId: recent.id } })).toBe(2);
    const rows = await db.booking.findMany({ where: { customerId: id } });
    expect(rows.find((b) => b.id === old.id)?.guideNote).toBeNull();
    expect(rows.find((b) => b.id === recent.id)?.guideNote).toBeTruthy();
  });

  it("apaga mensagens de mais de 1 ano e sessões vencidas. O que vale continua", async () => {
    const { id, cookie } = await person();
    const day = (n: number) => new Date(Date.now() - n * 86_400_000);
    await db.message.deleteMany();
    const sent = (createdAt: Date) =>
      ({
        kind: "password_changed",
        userId: id,
        status: "sent",
        createdAt,
        finishedAt: createdAt,
      }) as const;
    await db.message.createMany({ data: [sent(day(367)), sent(day(300))] });
    await db.session.create({ data: { userId: id, token: "velha", expiresAt: day(1) } });
    expect(await cleanOldData()).toBe(2);
    expect(await db.message.count()).toBe(1);
    expect((await send("get", "/v1/me", cookie)).status).toBe(200);
  });
});

describe("usar na própria empresa", () => {
  it("DEMO=off fecha a demonstração, e SAMPLE_DATA=off só cria os passeios", async () => {
    vi.stubEnv("DEMO", "off");
    vi.stubEnv("SAMPLE_DATA", "off");
    await seed(db);
    expect(await db.tour.count()).toBe(3);
    expect(await db.user.count()).toBe(0);
    expect(await db.night.count()).toBe(0);
    expect((await send("get", "/v1/nights")).body.data).toEqual([]);
    expect(await db.night.count()).toBe(0);
    expect((await send("post", "/v1/auth/demo").send({ role: "owner" })).status).toBe(404);
  });

  it("a primeira dona cria a senha pelo link, e ainda precisa do código do celular", async () => {
    const result = await createOwner(db, { name: "Rita Alves", email: "Rita@Empresa.com" });
    const code = "link" in result ? result.link.split("codigo=")[1] : "";
    const reset = await send("post", "/v1/auth/reset-password").send({ code, password: PASSWORD });
    expect(reset.status).toBe(204);
    const entered = await send("post", "/v1/auth/sign-in").send({
      email: "rita@empresa.com",
      password: PASSWORD,
    });
    expect(entered.body.user).toMatchObject({ role: "owner", twoFactor: false });
    expect((await send("get", "/v1/team", cookiesOf(entered))).status).toBe(403);
  });

  it("nunca transforma em dona uma conta que já existe", async () => {
    const { id } = await person();
    const result = await createOwner(db, { name: "Ana Lima", email: "ana@exemplo.com" });
    expect(result).toEqual({ problem: "Esse e-mail já tem conta" });
    expect((await db.user.findUniqueOrThrow({ where: { id } })).role).toBe("customer");
  });
});
