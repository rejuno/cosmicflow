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
const { changeNight } = await import("../../src/lib/agendaNight.ts");
const { forWorkspace } = await import("../../src/lib/workspaces.ts");
const { addDays, agencyToday } = await import("../../src/domain/agencyDay.ts");
const { startOf } = await import("../../src/domain/newNights.ts");
type Role = "customer" | "guide" | "owner";

// Depois das noites de exemplo, que vão até 30 dias
const DATE = addDays(agencyToday(new Date()), 40);

let ip = 0;
beforeEach(async () => {
  ip++;
  await clearDb();
  await seed(db);
});
afterAll(async () => {
  await db.$disconnect();
  await getDb().$disconnect();
});

const send = (method: "get" | "post" | "put", path: string, cookie: string[] = []) =>
  (method === "get"
    ? request(app).get(path)
    : method === "put"
      ? request(app).put(path)
      : request(app).post(path)
  )
    .set("X-Forwarded-For", `198.51.100.${ip}`)
    .set("Origin", SITE)
    .set("Cookie", cookie);

const cookiesOf = (res: request.Response) =>
  (res.headers["set-cookie"] as unknown as string[]).map((c) => c.split(";")[0] ?? "");

// Uma cópia de demonstração, com uma noite só do teste: às 20h30, com o Caio, 10 vagas
async function visitor(role: Role = "owner") {
  const cookie = cookiesOf(await send("post", "/v1/auth/demo").send({ role }));
  const copy = cookie.find((c) => c.startsWith("trilha.demo="))?.split("=")[1] ?? "";
  const mine = forWorkspace(db, copy);
  const people = await mine.user.findMany({ select: { id: true, name: true, role: true } });
  const idOf = (name: string) => people.find((p) => p.name === name)!.id;
  const tour = (await mine.tour.findFirst({ where: { slug: "observacao" } }))!;
  const night = await mine.night.create({
    data: {
      tourId: tour.id,
      guideId: idOf("Caio Reis"),
      nightDate: new Date(DATE),
      startsAt: startOf(DATE, "20:30"),
      seats: 10,
    },
  });
  const customers = people.filter((p) => p.role === "customer");
  const book = (customer: number, count: number, seenPriceCents?: number) =>
    createBooking({
      workspaceId: copy,
      customerId: customers[customer]!.id,
      nightId: night.id,
      people: count,
      idempotencyKey: randomUUID(),
      seenPriceCents,
    });
  const path = `/v1/agenda/nights/${night.id}`;
  const body = { time: "20:30", guideId: idOf("Caio Reis"), seats: 10 };
  return { cookie, copy, mine, idOf, night, path, body, book, customers };
}

describe("quem vê e quem muda", () => {
  it("só a dona muda. O guia só lê, e o cliente nem isso", async () => {
    for (const [method, path] of [
      ["get", `/v1/agenda/nights/${randomUUID()}`],
      ["put", `/v1/agenda/nights/${randomUUID()}`],
      ["get", "/v1/agenda/tours"],
      ["put", "/v1/agenda/tours/observacao"],
    ] as const) {
      expect((await send(method, path)).status).toBe(401);
    }
    for (const role of ["guide", "customer"] as const) {
      const { cookie, path, body } = await visitor(role);
      expect((await send("get", path, cookie)).status).toBe(role === "guide" ? 200 : 403);
      expect((await send("put", path, cookie).send({ ...body, seats: 5 })).status).toBe(403);
      expect((await send("get", "/v1/agenda/tours", cookie)).status).toBe(403);
      expect((await send("put", "/v1/agenda/tours/observacao", cookie).send({})).status).toBe(403);
    }
  });

  it("a noite de outra cópia não existe para ela", async () => {
    const [a, b] = [await visitor(), await visitor()];
    expect((await send("get", b.path, a.cookie)).status).toBe(404);
    expect((await send("put", b.path, a.cookie).send(a.body)).status).toBe(404);
    expect((await send("get", "/v1/agenda/nights/abc", a.cookie)).status).toBe(404);
  });
});

it("a página da noite traz quem vai, os contatos e quanto receber. Quem cancelou sai", async () => {
  const { cookie, mine, path, book, customers } = await visitor();
  const first = await book(0, 2);
  const second = await book(1, 3);
  if (first.status !== "created" || second.status !== "created") throw new Error("não reservou");
  await mine.user.update({
    where: { id: customers[0]!.id },
    data: { emergencyContactName: "Contato Exemplo", emergencyContactPhone: "+5561999990000" },
  });
  await mine.booking.update({
    where: { id: second.id },
    data: { status: "cancelled", cancelledAt: new Date(), cancelReason: "customer" },
  });

  const { status, body } = await send("get", path, cookie);
  expect(status).toBe(200);
  expect(body).toMatchObject({ date: DATE, takenSeats: 2, toReceiveCents: 36000, editable: true });
  expect(body.bookings).toHaveLength(1);
  expect(body.bookings[0]).toMatchObject({
    people: 2,
    totalCents: 36000,
    customer: { name: customers[0]!.name },
    emergencyContact: { name: "Contato Exemplo", phone: "+5561999990000" },
  });
  expect(JSON.stringify(body)).not.toContain("@");
});

describe("mudar a noite", () => {
  it("com 6 pessoas reservadas, recusa 5 vagas e aceita 6", async () => {
    const { cookie, mine, night, path, body, book } = await visitor();
    await book(0, 4);
    await book(1, 2);
    const refused = await send("put", path, cookie).send({ ...body, seats: 5 });
    expect(refused.status).toBe(409);
    expect(refused.body.error).toContain("6 pessoas");
    expect((await mine.night.findFirst({ where: { id: night.id } }))?.seats).toBe(10);

    const ok = await send("put", path, cookie).send({ ...body, seats: 6 });
    expect(ok.body).toMatchObject({ notified: 0, night: { seats: 6, takenSeats: 6 } });
  });

  it("baixar as vagas enquanto clientes reservam nunca deixa gente a mais", async () => {
    const { copy, mine, idOf, night, body, book, customers } = await visitor();
    await Promise.all([
      ...customers.map((_, i) => book(i, 2)),
      changeNight(copy, idOf("Marina Lopes"), night.id, { ...body, seats: 4 }),
      ...customers.map((_, i) => book(i, 1)),
    ]);
    const after = await mine.night.findFirst({
      where: { id: night.id },
      select: { seats: true, bookings: { select: { people: true } } },
    });
    const taken = after!.bookings.reduce((sum, { people }) => sum + people, 0);
    expect(taken).toBeGreaterThan(0);
    expect(taken).toBeLessThanOrEqual(after!.seats);
  });

  it("horário novo avisa quem reservou, e um segundo aviso substitui o primeiro", async () => {
    const { cookie, mine, path, body, book, customers } = await visitor();
    await book(0, 2);
    const kind = "night_changed" as const;
    const notices = () => mine.message.findMany({ where: { kind } });

    const res = await send("put", path, cookie).send({ ...body, time: "21:15" });
    expect(res.body).toMatchObject({
      notified: 1,
      night: { startsAt: startOf(DATE, "21:15").toISOString() },
    });
    const [first] = await notices();
    expect(first).toMatchObject({ userId: customers[0]!.id, status: "pending" });

    // Já entregue: a próxima mudança precisa de um aviso novo, com outro id
    await mine.message.updateMany({
      where: { kind },
      data: { status: "sent", finishedAt: new Date() },
    });
    await send("put", path, cookie).send({ ...body, time: "22:00" });
    const after = await notices();
    expect(after).toHaveLength(1);
    expect(after[0]).toMatchObject({ status: "pending" });
    expect(after[0]!.id).not.toBe(first!.id);

    // Mudar só as vagas não avisa ninguém
    const seats = await send("put", path, cookie).send({ ...body, time: "22:00", seats: 9 });
    expect(seats.body.notified).toBe(0);
    expect((await notices())[0]!.id).toBe(after[0]!.id);
  });

  it("um horário depois da meia-noite continua na mesma noite", async () => {
    const { cookie, path, body } = await visitor();
    const res = await send("put", path, cookie).send({ ...body, time: "01:00" });
    expect(res.body.night).toMatchObject({
      date: DATE,
      startsAt: `${addDays(DATE, 1)}T04:00:00.000Z`,
    });
  });

  it("recusa um guia que já tem passeio na data, e nada muda", async () => {
    const { cookie, mine, idOf, night, path, body } = await visitor();
    const family = (await mine.tour.findFirst({ where: { slug: "familia" } }))!;
    await mine.night.create({
      data: {
        tourId: family.id,
        guideId: idOf("Bia Santos"),
        nightDate: new Date(DATE),
        startsAt: startOf(DATE, "19:00"),
        seats: 10,
      },
    });
    const change = { ...body, time: "21:00", guideId: idOf("Bia Santos") };
    const res = await send("put", path, cookie).send(change);
    expect(res.status).toBe(409);
    expect(res.body.error).toContain("já tem um passeio");
    const same = await mine.night.findFirst({ where: { id: night.id } });
    expect(same).toMatchObject({ guideId: body.guideId, startsAt: startOf(DATE, "20:30") });

    const marina = await send("put", path, cookie).send({ ...body, guideId: idOf("Marina Lopes") });
    expect(marina.body.night.guide.name).toBe("Marina Lopes");
    const client = await send("put", path, cookie).send({ ...body, guideId: idOf("Ana Souza") });
    expect(client.body.details).toHaveProperty("guideId");
  });

  it("uma noite cancelada ou que já começou não muda", async () => {
    const { cookie, mine, night, path, body } = await visitor();
    await mine.night.update({ where: { id: night.id }, data: { status: "cancelled" } });
    expect((await send("put", path, cookie).send(body)).status).toBe(409);
    const past = addDays(DATE, -60);
    await mine.night.update({
      where: { id: night.id },
      data: { status: "open", nightDate: new Date(past), startsAt: startOf(past, "20:30") },
    });
    expect((await send("put", path, cookie).send(body)).status).toBe(409);
    expect((await send("get", path, cookie)).body).toMatchObject({ editable: false, sky: null });
  });
});

describe("mudar o passeio", () => {
  const TOUR = "/v1/agenda/tours/observacao";
  const change = {
    priceCents: 25000,
    defaultSeats: 8,
    summary: "Uma noite inteira de estrelas no cerrado.",
  };

  it("o preço novo vale só para reservas novas", async () => {
    const { cookie, mine, path, book } = await visitor();
    await book(0, 2);
    const res = await send("put", TOUR, cookie).send(change);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject(change);
    await book(1, 1);

    const prices = await mine.booking.findMany({
      where: { nightId: path.split("/").pop()! },
      select: { unitPriceCents: true },
      orderBy: { createdAt: "asc" },
    });
    expect(prices.map((b) => b.unitPriceCents)).toEqual([18000, 25000]);
    // O site da cópia já mostra o novo, e a noite aberta mantém as vagas dela
    const tours = await send("get", "/v1/me/tours", cookie);
    expect(tours.body.data).toContainEqual(
      expect.objectContaining({ slug: "observacao", priceCents: 25000, summary: change.summary }),
    );
    expect((await send("get", path, cookie)).body.seats).toBe(10);
  });

  it("quem viu o preço antigo não reserva sem saber do novo", async () => {
    const { cookie, book } = await visitor();
    await send("put", TOUR, cookie).send(change);
    expect(await book(0, 2, 18000)).toMatchObject({ status: "refused", reason: "price_changed" });
    expect(await book(0, 2, 25000)).toMatchObject({ status: "created" });
  });

  it("não muda o passeio das outras cópias", async () => {
    const [a, b] = [await visitor(), await visitor()];
    await send("put", TOUR, a.cookie).send(change);
    const price = (await b.mine.tour.findFirst({ where: { slug: "observacao" } }))?.priceCents;
    expect(price).toBe(18000);
    expect(await db.tour.count({ where: { priceCents: 25000 } })).toBe(1);
  });

  it.each([
    ["priceCents", 0],
    ["priceCents", 18050],
    ["priceCents", 500100],
    ["defaultSeats", 31],
    ["summary", "curto"],
    ["summary", "a".repeat(201)],
  ])("recusa %s = %s, e diz qual campo", async (field, value) => {
    const { cookie } = await visitor();
    const res = await send("put", TOUR, cookie).send({ ...change, [field]: value });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.details)).toEqual([field]);
  });

  it("um passeio que não existe responde 404", async () => {
    const { cookie } = await visitor();
    expect((await send("put", "/v1/agenda/tours/marte", cookie).send(change)).status).toBe(404);
  });
});
