import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { seed } from "../../prisma/seed.ts";
import { clearDb, db, TEST_DATABASE_URL } from "./testDb.ts";

// A previsão é de mentira. O resto passa pelo banco de verdade
const mocks = vi.hoisted(() => ({ getSkyScore: vi.fn() }));
vi.mock("../../src/services/skyScore.ts", () => ({ getSkyScore: mocks.getSkyScore }));

const SITE = "https://site.exemplo";
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.BETTER_AUTH_SECRET = "segredo-so-dos-testes-com-mais-de-32-letras";
process.env.ALLOWED_ORIGINS = SITE;
const { default: app } = await import("../../src/app.ts");
const { getDb } = await import("../../src/lib/db.ts");
const { createBooking } = await import("../../src/lib/bookings.ts");
const { MAIN_WORKSPACE } = await import("../../src/lib/workspaces.ts");

const HOUR = 60 * 60 * 1000;
let ip = 0;
let tourId: string;
let guideId: string;

beforeEach(async () => {
  ip++;
  vi.resetAllMocks();
  sky(8.2, "good");
  await clearDb();
  const guide = { name: "Caio", email: "caio@exemplo.com", role: "guide" as const };
  guideId = (await db.user.create({ data: guide })).id;
  const place = await db.place.create({
    data: { slug: "vila", name: "Vila", city: "Vila, GO", latitude: -14.1, longitude: -47.5 },
  });
  const tour = { slug: "a", name: "A", summary: "Teste", priceCents: 20000 };
  tourId = (
    await db.tour.create({
      data: { ...tour, placeId: place.id, defaultSeats: 10, durationMinutes: 120 },
    })
  ).id;
});
afterAll(async () => {
  await db.$disconnect();
  await getDb().$disconnect();
});

const sky = (score: number, level: string) => mocks.getSkyScore.mockResolvedValue({ score, level });

// Uma noite que começa daqui a tantas horas. A data segue a regra do banco: do meio-dia ao meio-dia
async function nightIn(hours: number, seats = 10) {
  const startsAt = new Date(Date.now() + hours * HOUR);
  const nightDate = new Date(startsAt.getTime() - 15 * HOUR); // Brasília (3h) e o meio-dia (12h)
  nightDate.setUTCHours(0, 0, 0, 0);
  const data = { tourId, guideId, nightDate, startsAt, seats };
  return (await db.night.create({ data })).id;
}

function send(method: "get" | "post" | "put", path: string, cookie: string[] = []) {
  const call = request(app)[method](path);
  return call
    .set("X-Forwarded-For", `192.0.2.${100 + ip}`)
    .set("Origin", SITE)
    .set("Cookie", cookie);
}

async function customer(name: string) {
  const res = await send("post", "/v1/auth/sign-up").send({
    name: `${name} Teste`,
    birthDate: "1990-05-10",
    phone: "(61) 99999-0000",
    email: `${name}@exemplo.com`,
    password: "estrela123",
    acceptedTerms: true,
  });
  const cookies = (res.headers["set-cookie"] ?? []) as unknown as string[];
  return { id: res.body.user.id as string, cookie: cookies.map((c) => c.split(";")[0] ?? "") };
}

async function reserve(customerId: string, nightId: string, people = 2) {
  const request = { workspaceId: MAIN_WORKSPACE, customerId, nightId, people };
  const result = await createBooking({ ...request, idempotencyKey: randomUUID() });
  if (result.status === "refused") throw new Error(result.reason);
  return `/v1/bookings/${result.id}`;
}

describe("cancelar", () => {
  it("no prazo: cancela sem olhar a previsão, e a vaga volta para a lista", async () => {
    const ana = await customer("ana");
    const nightId = await nightIn(49, 2);
    const path = await reserve(ana.id, nightId);
    mocks.getSkyScore.mockRejectedValue(new Error("fora do ar"));

    const res = await send("post", `${path}/cancel`, ana.cookie);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: "cancelled",
      cancelReason: "customer",
      cancelledAt: expect.any(String),
      cancellation: { allowed: false, answer: "already_cancelled" },
    });
    const bruno = await customer("bruno");
    await expect(reserve(bruno.id, nightId)).resolves.toContain("/v1/bookings/");
  });

  it("fora do prazo com céu bom: recusa e orienta. Dizer que o céu está ruim não adianta", async () => {
    const ana = await customer("ana");
    const path = await reserve(ana.id, await nightIn(47));

    const lie = { reason: "sky", sky: { score: 0 }, cancelReason: "sky" };
    const res = await send("post", `${path}/cancel`, ana.cookie).send(lie);

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/48 horas.*agência/);
    expect((await db.booking.findFirstOrThrow()).status).toBe("confirmed");
    const { body } = await send("get", path, ana.cookie);
    expect(body.cancellation).toMatchObject({ allowed: false, answer: "too_late" });
  });

  it("fora do prazo com céu fechado: cancela, e o motivo fica guardado", async () => {
    const ana = await customer("ana");
    const path = await reserve(ana.id, await nightIn(2));
    sky(2.8, "poor");

    const { body } = await send("get", path, ana.cookie);
    expect(body).toMatchObject({
      sky: { status: "available", score: 2.8, level: "poor" },
      cancellation: { allowed: true, answer: "bad_sky" },
    });
    expect((await send("post", `${path}/cancel`, ana.cookie)).body.cancelReason).toBe("sky");
  });

  it("fora do prazo e sem previsão: não adivinha", async () => {
    const ana = await customer("ana");
    const path = await reserve(ana.id, await nightIn(2));
    mocks.getSkyScore.mockResolvedValue(null);
    const res = await send("post", `${path}/cancel`, ana.cookie);
    expect([res.status, res.body.error]).toEqual([409, expect.stringMatching(/previsão/)]);
  });

  it("dois cliques juntos dão certo, e a data do cancelamento não muda depois", async () => {
    const ana = await customer("ana");
    const path = await reserve(ana.id, await nightIn(72));
    const click = () => send("post", `${path}/cancel`, ana.cookie);

    const both = await Promise.all([click(), click()]);
    expect(both.map((r) => r.status)).toEqual([200, 200]);
    expect((await click()).body.cancelledAt).toBe(both[0].body.cancelledAt);
  });

  it("ninguém vê, cancela ou muda a reserva de outra pessoa", async () => {
    const [ana, bruno] = [await customer("ana"), await customer("bruno")];
    const path = await reserve(ana.id, await nightIn(72));
    const travelers = { travelers: ["Bruno Um", "Bruno Dois"] };

    for (const cookie of [bruno.cookie, []]) {
      const status = cookie.length ? 404 : 401;
      expect((await send("get", path, cookie)).status).toBe(status);
      expect((await send("post", `${path}/cancel`, cookie)).status).toBe(status);
      expect((await send("put", `${path}/travelers`, cookie).send(travelers)).status).toBe(status);
    }
    expect((await db.booking.findFirstOrThrow()).status).toBe("confirmed");
    expect(await db.traveler.count()).toBe(0);
  });

  it("o banco recusa uma cancelada sem data, e uma confirmada com data", async () => {
    const ana = await customer("ana");
    await reserve(ana.id, await nightIn(72));
    const set = (data: object) => db.booking.updateMany({ data });
    await expect(set({ status: "cancelled" })).rejects.toThrow(/cancelled_has_date/);
    await expect(set({ cancelledAt: new Date() })).rejects.toThrow(/cancelled_has_date/);
    await expect(set({ guideNote: "" })).rejects.toThrow(/guide_note_length/);
  });
});

describe("quem vai", () => {
  const FORM = {
    travelers: ["Ana Teste", "  Lia Teste  "],
    guideNote: "Uma criança de 7 anos",
    emergencyContactName: "Beto Teste",
    emergencyContactPhone: "(61) 98888-0000",
  };

  it("guarda os nomes em ordem, o recado e o contato. Enviar de novo substitui", async () => {
    const ana = await customer("ana");
    const path = await reserve(ana.id, await nightIn(72));
    const save = (body: object) => send("put", `${path}/travelers`, ana.cookie).send(body);

    expect((await send("get", path, ana.cookie)).body).toMatchObject({
      travelers: [],
      guideNote: null,
      emergencyContact: null,
    });
    const first = await save(FORM);
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({
      travelers: ["Ana Teste", "Lia Teste"],
      guideNote: "Uma criança de 7 anos",
      emergencyContact: { name: "Beto Teste", phone: "(61) 98888-0000" },
    });
    // Nada de coordenadas, chaves ou ids internos na resposta
    expect(first.text).not.toMatch(/latitude|idempotency|customer|workspace|nightId/i);

    const again = await save({ travelers: ["Lia Teste", "Ana Teste"], guideNote: "" });
    expect(again.body).toMatchObject({
      travelers: ["Lia Teste", "Ana Teste"],
      guideNote: null,
      emergencyContact: null,
    });
  });

  it("dois envios juntos não misturam os nomes", async () => {
    const ana = await customer("ana");
    const path = await reserve(ana.id, await nightIn(72));
    const save = (n: string) =>
      send("put", `${path}/travelers`, ana.cookie).send({ travelers: [`Um ${n}`, `Dois ${n}`] });
    const results = await Promise.all(["A", "B", "C"].map(save));
    expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
    const { travelers } = (await send("get", path, ana.cookie)).body;
    expect(travelers[0].slice(-1)).toBe(travelers[1].slice(-1));
  });

  it("pede o nome de todas as pessoas, e o contato inteiro", async () => {
    const ana = await customer("ana");
    const path = await reserve(ana.id, await nightIn(72), 3);
    const save = (body: object) => send("put", `${path}/travelers`, ana.cookie).send(body);

    const two = await save({ travelers: ["Ana Teste", "Lia Teste"] });
    expect([two.status, two.body.details]).toEqual([
      400,
      { travelers: "Escreva o nome das 3 pessoas" },
    ]);
    const blank = await save({ travelers: ["Ana Teste", " ", "Lia Teste"] });
    expect(blank.body.details).toEqual({ "travelers.1": "Escreva o nome de quem vai" });
    const half = await save({ ...FORM, emergencyContactPhone: undefined });
    expect(half.body.details).toEqual({ emergencyContactPhone: "Escreva o telefone com DDD" });
    expect(await db.traveler.count()).toBe(0);
  });

  it("não muda uma reserva cancelada nem um passeio que já começou", async () => {
    const ana = await customer("ana");
    const path = await reserve(ana.id, await nightIn(72));
    await send("post", `${path}/cancel`, ana.cookie);
    expect((await send("put", `${path}/travelers`, ana.cookie).send(FORM)).status).toBe(409);

    const other = await nightIn(100);
    const started = await reserve(ana.id, other);
    const startsAt = new Date(Date.now() - 60_000);
    const nightDate = new Date(startsAt.getTime() - 15 * HOUR);
    nightDate.setUTCHours(0, 0, 0, 0);
    await db.night.update({ where: { id: other }, data: { startsAt, nightDate } });
    expect((await send("put", `${started}/travelers`, ana.cookie).send(FORM)).status).toBe(409);
    expect((await send("post", `${started}/cancel`, ana.cookie)).body.error).toMatch(/já começou/);
  });
});

it("na demonstração, apagar a cópia leva a reserva e os nomes", async () => {
  await clearDb();
  await seed(db);
  const enter = await send("post", "/v1/auth/demo").send({ role: "customer" });
  const set = (enter.headers["set-cookie"] ?? []) as unknown as string[];
  const cookie = set.map((c) => c.split(";")[0] ?? "");
  const copy = cookie.find((c) => c.startsWith("trilha.demo="))?.split("=")[1] ?? "";
  const nights = await send("get", "/v1/me/nights?pageSize=50", cookie);
  const nightId = nights.body.data.at(-1).id;
  const booking = await send("post", "/v1/bookings", cookie).send({
    nightId,
    people: 1,
    idempotencyKey: randomUUID(),
  });
  const path = `/v1/bookings/${booking.body.id}`;
  const saved = await send("put", `${path}/travelers`, cookie).send({ travelers: ["Ana Souza"] });
  expect(saved.status).toBe(200);
  expect(await db.traveler.count({ where: { workspaceId: copy } })).toBe(1);

  await db.workspace.delete({ where: { id: copy } });
  expect(await db.traveler.count()).toBe(0);
});
