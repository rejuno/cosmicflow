import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { seed } from "../../prisma/seed.ts";
import { clearBookings, clearDb, db, TEST_DATABASE_URL } from "./testDb.ts";

// A previsão é de mentira. O resto passa pelo banco de verdade
const mocks = vi.hoisted(() => ({ getSkyScore: vi.fn() }));
vi.mock("../../src/services/skyScore.ts", () => ({ getSkyScore: mocks.getSkyScore }));

process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.BETTER_AUTH_SECRET = "segredo-so-dos-testes-com-mais-de-32-letras";
const { default: app } = await import("../../src/app.ts");
const { getDb } = await import("../../src/lib/db.ts");
const { forWorkspace } = await import("../../src/lib/workspaces.ts");
const { agencyToday } = await import("../../src/domain/agencyDay.ts");
const { getAgendaMonth, getOverview } = await import("../../src/services/agenda.ts");

const MONTH = agencyToday(new Date()).slice(0, 7);
const AGENDA = `/v1/agenda?month=${MONTH}`;
const OVERVIEW = "/v1/agenda/overview";
type Role = "customer" | "guide" | "owner";

let ip = 0;
beforeEach(async () => {
  ip++;
  mocks.getSkyScore.mockResolvedValue({ score: 8.2, level: "good" });
  await clearDb();
  await seed(db);
});
afterAll(async () => {
  await db.$disconnect();
  await getDb().$disconnect();
});

const get = (path: string, cookie: string[] = []) =>
  request(app).get(path).set("X-Forwarded-For", `192.0.2.${ip}`).set("Cookie", cookie);

async function visitor(role: Role = "owner") {
  const res = await request(app)
    .post("/v1/auth/demo")
    .set("X-Forwarded-For", `192.0.2.${ip}`)
    .send({ role });
  const cookie = (res.headers["set-cookie"] as unknown as string[]).map(
    (c) => c.split(";")[0] ?? "",
  );
  const copy = cookie.find((c) => c.startsWith("trilha.demo="))?.split("=")[1] ?? "";
  return { cookie, copy, mine: forWorkspace(db, copy) };
}

describe("quem vê a agenda", () => {
  it.each([AGENDA, OVERVIEW])("%s: sem entrar, 401. Cliente e guia, 403", async (path) => {
    expect((await get(path)).status).toBe(401);
    for (const role of ["customer", "guide"] as const) {
      const { cookie } = await visitor(role);
      const res = await get(path, cookie);
      expect(res.status).toBe(403);
      expect(res.body.data).toBeUndefined();
    }
    const { cookie } = await visitor();
    const res = await get(path, cookie);
    expect(res.status).toBe(200);
    expect(res.headers["cache-control"]).toBe("private, no-store");
  });

  it("recusa um mês que não existe", async () => {
    const { cookie } = await visitor();
    for (const month of ["2026-13", "dezembro", ""]) {
      expect((await get(`/v1/agenda?month=${month}`, cookie)).status).toBe(400);
    }
  });

  it("cada cópia só vê as próprias noites, sem o contato de ninguém", async () => {
    const [a, b] = [await visitor(), await visitor()];
    const mine = new Set((await a.mine.night.findMany()).map(({ id }) => id));
    const res = await get(AGENDA, a.cookie);
    expect(res.body.data.every(({ id }: { id: string }) => mine.has(id))).toBe(true);
    const other = await get(AGENDA, b.cookie);
    expect(other.body.data.some(({ id }: { id: string }) => mine.has(id))).toBe(false);
    expect(res.text).not.toMatch(/@|99999/);
  });
});

describe("as noites do mês", () => {
  it("traz as canceladas e as que já passaram, sem nota do céu", async () => {
    const { copy, mine } = await visitor();
    const sample = await mine.night.findFirstOrThrow({ orderBy: { startsAt: "asc" } });
    const { tourId, guideId } = sample;
    await mine.night.create({
      data: {
        tourId,
        guideId,
        nightDate: new Date("2026-03-10"),
        startsAt: new Date("2026-03-10T23:30:00Z"),
        seats: 10,
      },
    });
    await mine.night.create({
      data: {
        tourId,
        guideId,
        nightDate: new Date("2099-03-31"),
        startsAt: new Date("2099-03-31T23:30:00Z"),
        seats: 10,
        status: "cancelled",
      },
    });

    expect(await getAgendaMonth(copy, "2026-03")).toMatchObject([
      { date: "2026-03-10", status: "open", sky: null },
    ]);
    expect(await getAgendaMonth(copy, "2099-03")).toMatchObject([
      { date: "2099-03-31", status: "cancelled", sky: null },
    ]);
    expect(await getAgendaMonth(copy, "2099-04")).toEqual([]);
  });
});

describe("a visão geral", () => {
  // Uma cópia só com as noites do teste
  async function scene() {
    const visit = await visitor();
    await clearBookings(visit.copy);
    const nights = await visit.mine.night.findMany({
      orderBy: { startsAt: "asc" },
      where: { startsAt: { gt: new Date() } },
    });
    const ana = await visit.mine.user.findFirstOrThrow({ where: { name: "Ana Souza" } });
    const reserve = (index: number, people: number, unitPriceCents: number, cancelled = false) =>
      visit.mine.booking.create({
        data: {
          nightId: nights[index]!.id,
          customerId: ana.id,
          people,
          unitPriceCents,
          idempotencyKey: randomUUID(),
          ...(cancelled && {
            status: "cancelled",
            cancelReason: "customer",
            cancelledAt: new Date(),
          }),
        },
      });
    return { ...visit, nights, reserve };
  }

  it("soma o preço combinado, e o que foi cancelado não conta", async () => {
    const { copy, nights, reserve } = await scene();
    await reserve(1, 2, 15000);
    await reserve(0, 5, 18000, true);

    const { numbers, next } = await getOverview(copy);

    expect(numbers).toMatchObject({
      nights: nights.length,
      seats: nights.reduce((sum, { seats }) => sum + seats, 0),
      takenSeats: 2,
      toReceiveCents: 30000,
    });
    expect(next).toMatchObject({ id: nights[1]!.id, takenSeats: 2 });
  });

  it("céu fechado com reserva pede uma decisão. Noite cancelada sai das contas", async () => {
    const { copy, mine, nights, reserve } = await scene();
    mocks.getSkyScore.mockResolvedValue({ score: 1.2, level: "poor" });
    await reserve(0, 3, 18000);

    const before = await getOverview(copy);
    expect(before.decisions).toMatchObject([{ kind: "closed_sky", night: { id: nights[0]!.id } }]);

    await mine.night.update({ where: { id: nights[0]!.id }, data: { status: "cancelled" } });
    const after = await getOverview(copy);
    expect(after.decisions).toEqual([]);
    expect(after.numbers.nights).toBe(before.numbers.nights - 1);
    expect(after.next).toBeNull();
  });

  it("a demonstração já nasce com reservas, e a principal não", async () => {
    const { cookie } = await visitor();
    const { body } = await get(OVERVIEW, cookie);
    expect(body.numbers.takenSeats).toBeGreaterThan(10);
    expect(body.next.takenSeats).toBeGreaterThan(0);
    const { MAIN_WORKSPACE } = await import("../../src/lib/workspaces.ts");
    expect(await forWorkspace(db, MAIN_WORKSPACE).booking.count()).toBe(0);
  });
});
