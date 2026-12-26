import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { seed } from "../../prisma/seed.ts";
import { clearDb, db, TEST_DATABASE_URL } from "./testDb.ts";

const SITE = "https://site.exemplo";
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.BETTER_AUTH_SECRET = "segredo-so-dos-testes-com-mais-de-32-letras";
process.env.ALLOWED_ORIGINS = SITE;
const { default: app } = await import("../../src/app.ts");
const { getDb } = await import("../../src/lib/db.ts");
const { createBooking } = await import("../../src/lib/bookings.ts");
const { forWorkspace, MAIN_WORKSPACE } = await import("../../src/lib/workspaces.ts");

const NOW = new Date("2027-01-10T12:00:00-03:00");
const PEOPLE = 20;

let ip = 0;
let customers: string[];
let tourId: string;
let guideId: string;

beforeEach(async () => {
  ip++;
  await clearDb();
  await db.user.createMany({
    data: Array.from({ length: PEOPLE }, (_, i) => ({
      name: `Cliente ${i}`,
      email: `cliente${i}@exemplo.com`,
    })),
  });
  customers = (await db.user.findMany()).map((u) => u.id);
  guideId = (
    await db.user.create({ data: { name: "Caio", email: "caio@exemplo.com", role: "guide" } })
  ).id;
  const place = await db.place.create({
    data: { slug: "vila", name: "Vila", city: "Vila, GO", latitude: -14.1, longitude: -47.5 },
  });
  tourId = (
    await db.tour.create({
      data: {
        placeId: place.id,
        slug: "a",
        name: "A",
        summary: "Teste",
        priceCents: 20000,
        defaultSeats: 10,
        durationMinutes: 120,
      },
    })
  ).id;
});
afterAll(async () => {
  await db.$disconnect();
  await getDb().$disconnect();
});

async function night(seats: number, date = "2027-01-15") {
  const startsAt = new Date(`${date}T20:30:00-03:00`);
  const data = { tourId, guideId, nightDate: new Date(date), startsAt, seats };
  return (await db.night.create({ data })).id;
}

const book = (nightId: string, customerId = customers[0] ?? "", changes = {}) =>
  createBooking(
    {
      workspaceId: MAIN_WORKSPACE,
      nightId,
      customerId,
      people: 1,
      idempotencyKey: randomUUID(),
      ...changes,
    },
    NOW,
  );

const seatsSold = async (nightId: string) =>
  (await db.booking.aggregate({ where: { nightId }, _sum: { people: true } }))._sum.people ?? 0;

describe("a última vaga", () => {
  // REPEATS=49 roda 50 vezes. A falha depende de tempo: uma vez só poderia passar por sorte
  const repeats = Number(process.env.REPEATS ?? 4);

  it("20 pedidos ao mesmo tempo para 1 vaga: só 1 consegue", { repeats }, async () => {
    const last = await night(1);

    const results = await Promise.all(customers.map((customer) => book(last, customer)));

    expect(await seatsSold(last)).toBe(1);
    expect(results.filter((r) => r.status === "created")).toHaveLength(1);
    expect(results.filter((r) => r.status === "refused" && r.reason === "full")).toHaveLength(19);
  });
});

describe("as regras da reserva", () => {
  it("o clique duplo não cria duas reservas, nem com os pedidos juntos", async () => {
    const id = await night(10);
    const click = { idempotencyKey: randomUUID(), people: 2 };

    const results = await Promise.all([1, 2, 3].map(() => book(id, undefined, click)));

    expect(results.map((r) => r.status).sort()).toEqual([
      "already_created",
      "already_created",
      "created",
    ]);
    expect(await seatsSold(id)).toBe(2);
  });

  it("a mesma chave não vale para outra noite, nem com os pedidos juntos", async () => {
    const [a, b] = [await night(10), await night(10, "2027-01-16")];
    const click = { idempotencyKey: randomUUID() };

    const results = await Promise.all([book(a, undefined, click), book(b, undefined, click)]);

    expect(results.filter((r) => r.status === "created")).toHaveLength(1);
    expect(results).toContainEqual(expect.objectContaining({ reason: "key_reused" }));
  });

  it("a mesma pessoa não reserva a mesma noite duas vezes, mas pode depois de cancelar", async () => {
    const id = await night(10);
    const both = await Promise.all([book(id), book(id)]);
    expect(both.filter((r) => r.status === "created")).toHaveLength(1);
    expect(both).toContainEqual(expect.objectContaining({ reason: "repeated" }));

    await db.booking.updateMany({ data: { status: "cancelled", cancelledAt: NOW } });
    expect((await book(id)).status).toBe("created");
  });

  it("um grupo maior que as vagas livres é recusado inteiro", async () => {
    const id = await night(5);
    await book(id, customers[0], { people: 3 });
    expect(await book(id, customers[1], { people: 3 })).toMatchObject({
      reason: "full",
      freeSeats: 2,
    });
    expect((await book(id, customers[1], { people: 2 })).status).toBe("created");
  });

  it("recusa uma noite cancelada, uma que já começou e uma que não existe", async () => {
    const cancelled = await night(5);
    await db.night.update({ where: { id: cancelled }, data: { status: "cancelled" } });
    expect(await book(cancelled)).toMatchObject({ reason: "closed" });
    expect(await book(await night(5, "2027-01-09"))).toMatchObject({ reason: "started" });
    expect(await book(randomUUID())).toMatchObject({ reason: "not_found" });
  });

  it("mudar o preço não muda o que já foi reservado", async () => {
    const id = await night(10);
    await book(id, customers[0]);
    await db.tour.updateMany({ data: { priceCents: 25000 } });
    await book(id, customers[1]);
    const prices = await db.booking.findMany({ orderBy: { unitPriceCents: "asc" } });
    expect(prices.map((b) => b.unitPriceCents)).toEqual([20000, 25000]);
  });

  it("o banco recusa valores impossíveis, mesmo sem passar pelo servidor", async () => {
    const id = await night(30);
    const row = { nightId: id, customerId: customers[0] ?? "", idempotencyKey: randomUUID() };
    const create = (changes: object) =>
      db.booking.create({ data: { ...row, people: 1, unitPriceCents: 1, ...changes } });
    await expect(create({ people: 9 })).rejects.toThrow(/people_range/);
    await expect(create({ people: 0 })).rejects.toThrow(/people_range/);
    await expect(create({ unitPriceCents: 0 })).rejects.toThrow(/price_positive/);
  });
});

describe("as rotas", () => {
  const send = (method: "get" | "post", path: string, cookie: string[] = []) =>
    (method === "get" ? request(app).get(path) : request(app).post(path))
      .set("X-Forwarded-For", `198.51.100.${ip}`)
      .set("Origin", SITE)
      .set("Cookie", cookie);
  const cookiesOf = (res: request.Response) =>
    ((res.headers["set-cookie"] ?? []) as unknown as string[]).map((c) => c.split(";")[0] ?? "");

  async function signUp(name: string) {
    const res = await send("post", "/v1/auth/sign-up").send({
      name: `${name} Teste`,
      birthDate: "1990-05-10",
      phone: "(61) 99999-0000",
      email: `${name}@exemplo.com`,
      password: "estrela123",
      acceptedTerms: true,
    });
    expect(res.status).toBe(201);
    return { id: res.body.user.id as string, cookie: cookiesOf(res) };
  }
  // Longe no futuro: as rotas usam o relógio de verdade
  const later = () => night(10, "2099-01-15");
  const reserve = (cookie: string[], nightId: string, changes = {}) =>
    send("post", "/v1/bookings", cookie).send({
      nightId,
      people: 2,
      idempotencyKey: randomUUID(),
      ...changes,
    });

  it("reserva, mostra o comprovante e diminui as vagas da lista", async () => {
    const ana = await signUp("ana");
    const id = await later();
    const idempotencyKey = randomUUID();

    const first = await reserve(ana.cookie, id, { idempotencyKey });
    expect(first.status).toBe(201);
    expect(first.body).toEqual({
      id: expect.any(String),
      status: "confirmed",
      people: 2,
      unitPriceCents: 20000,
      totalCents: 40000,
      createdAt: expect.any(String),
      night: {
        id,
        date: "2099-01-15",
        startsAt: "2099-01-15T23:30:00.000Z",
        tour: { slug: "a", name: "A" },
        place: { name: "Vila", city: "Vila, GO" },
        guide: { name: "Caio" },
      },
    });

    const again = await reserve(ana.cookie, id, { idempotencyKey });
    expect([again.status, again.body.id]).toEqual([200, first.body.id]);

    expect((await send("get", "/v1/bookings", ana.cookie)).body.data).toEqual([first.body]);
    const nights = await send("get", "/v1/nights?from=2099-01-15&to=2099-01-15");
    expect(nights.body.data[0]).toMatchObject({ seats: 10, freeSeats: 8 });
    expect(nights.text).not.toContain(ana.id);
  });

  it("ninguém abre a reserva de outra pessoa, nem sabendo o id", async () => {
    const [ana, bruno] = [await signUp("ana"), await signUp("bruno")];
    const { body } = await reserve(ana.cookie, await later());
    const path = `/v1/bookings/${body.id}`;

    expect((await send("get", path, ana.cookie)).status).toBe(200);
    expect((await send("get", path, bruno.cookie)).status).toBe(404);
    expect((await send("get", "/v1/bookings", bruno.cookie)).body.data).toEqual([]);
    expect((await send("get", "/v1/bookings/qualquer", ana.cookie)).status).toBe(404);
  });

  it("reserva sempre em nome de quem entrou, com o preço do servidor", async () => {
    const [ana, bruno] = [await signUp("ana"), await signUp("bruno")];
    const res = await reserve(ana.cookie, await later(), {
      customerId: bruno.id,
      unitPriceCents: 1,
      workspaceId: randomUUID(),
    });
    expect(res.body.unitPriceCents).toBe(20000);
    expect((await db.booking.findFirstOrThrow()).customerId).toBe(ana.id);
  });

  it("sem login responde 401; guia e dona, 403", async () => {
    const id = await later();
    expect((await reserve([], id)).status).toBe(401);
    expect((await send("get", "/v1/bookings")).status).toBe(401);
    const { id: person, cookie } = await signUp("equipe");
    for (const role of ["guide", "owner"] as const) {
      await db.user.update({ where: { id: person }, data: { role, twoFactorEnabled: true } });
      expect((await reserve(cookie, id)).status).toBe(403);
      expect((await send("get", "/v1/bookings", cookie)).status).toBe(403);
    }
    expect(await db.booking.count()).toBe(0);
  });

  it("explica o que está errado no pedido, e quantas vagas restam", async () => {
    const { cookie } = await signUp("ana");
    const wrong = await reserve(cookie, "x", { people: 9, idempotencyKey: undefined });
    expect(wrong.status).toBe(400);
    expect(Object.keys(wrong.body.details)).toEqual(["nightId", "people", "idempotencyKey"]);

    const small = await reserve(cookie, await night(1, "2099-02-01"));
    expect([small.status, small.body.error]).toEqual([409, "Resta só 1 vaga nesta noite"]);
  });

  it("na demonstração, a reserva fica só na cópia do visitante", async () => {
    await seed(db); // a cópia precisa dos lugares
    const mainNight = await later();
    const enter = async () => {
      const cookie = cookiesOf(await send("post", "/v1/auth/demo").send({ role: "customer" }));
      return {
        cookie,
        copy: cookie.find((c) => c.startsWith("trilha.demo="))?.split("=")[1] ?? "",
      };
    };
    const [a, b] = [await enter(), await enter()];
    // A noite vem da lista da própria pessoa, como no site
    const listOf = async (cookie: string[]) =>
      (await send("get", "/v1/me/nights?pageSize=50", cookie)).body.data;
    const [mine] = await listOf(a.cookie);

    expect((await reserve(a.cookie, mainNight)).status).toBe(404);
    expect((await reserve(b.cookie, mine.id)).status).toBe(404);
    expect((await reserve(a.cookie, mine.id)).status).toBe(201);
    const freeSeats = mine.freeSeats - 2;
    expect((await listOf(a.cookie))[0]).toMatchObject({ id: mine.id, freeSeats });
    expect((await listOf(b.cookie))[0].freeSeats).toBe(mine.freeSeats);
    expect((await send("get", "/v1/me/tours", a.cookie)).body.data).toHaveLength(3);
    for (const path of ["/v1/me/nights", "/v1/me/tours"]) {
      expect((await send("get", path)).status).toBe(401);
    }
    const ofAna = { customer: { name: "Ana Souza" } }; // sem as reservas de exemplo
    expect(await forWorkspace(db, MAIN_WORKSPACE).booking.count()).toBe(0);
    expect(await forWorkspace(db, a.copy).booking.count({ where: ofAna })).toBe(1);

    // Apagar a cópia leva a reserva junto
    await db.workspace.delete({ where: { id: a.copy } });
    expect(await db.booking.count({ where: { workspaceId: a.copy } })).toBe(0);
  });
});
