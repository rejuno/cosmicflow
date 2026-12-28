// OS NÚMEROS BATEM? O teste soma as reservas uma a uma, sem SQL, e compara com a resposta do banco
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
const { forWorkspace } = await import("../../src/lib/workspaces.ts");
const { getFinance } = await import("../../src/services/finance.ts");
const { PERIODS } = await import("../../src/domain/finance.ts");
type Role = "customer" | "guide" | "owner";

const FINANCE = "/v1/agenda/finance";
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

const from = (call: request.Test, cookie: string[]) =>
  call.set("X-Forwarded-For", `198.51.100.${ip}`).set("Origin", SITE).set("Cookie", cookie);
const get = (path: string, cookie: string[] = []) => from(request(app).get(path), cookie);

async function visitor(role: Role = "owner") {
  const res = await from(request(app).post("/v1/auth/demo"), []).send({ role });
  const cookie = ((res.headers["set-cookie"] ?? []) as unknown as string[]).map(
    (c) => c.split(";")[0] ?? "",
  );
  const copy = cookie.find((c) => c.startsWith("trilha.demo="))?.split("=")[1] ?? "";
  return { cookie, copy, mine: forWorkspace(db, copy) };
}
type Copy = Awaited<ReturnType<typeof visitor>>["mine"];

const readAll = (mine: Copy) =>
  mine.booking.findMany({
    include: { payments: true, night: { include: { tour: true } } },
    orderBy: [{ night: { startsAt: "asc" } }, { id: "asc" }],
  });

// Todo tipo de reserva que existe, espalhado pelas noites de exemplo
async function mixUp(mine: Copy) {
  const owner = await mine.user.findFirstOrThrow({ where: { role: "owner" } });
  for (const [i, booking] of (await readAll(mine)).entries()) {
    const id = booking.id;
    const cancelledAt = new Date();
    switch (i % 7) {
      case 0: // o preço combinado não é o da tabela
        await mine.booking.update({ where: { id }, data: { unitPriceCents: 12345 } });
        break;
      case 1: // pagou, desfez e pagou de outro jeito
        await mine.payment.updateMany({
          where: { bookingId: id, undoneAt: null },
          data: { undoneAt: cancelledAt, undoneBy: owner.id },
        });
        await mine.payment.create({
          data: { bookingId: id, amountCents: 7001, method: "cash", receivedBy: owner.id },
        });
        break;
      case 2:
        if (booking.payments.length === 0) {
          const data = { status: "cancelled", cancelledAt, cancelReason: "agency" } as const;
          await mine.booking.update({ where: { id }, data: { ...data, attendance: null } });
        }
        break;
      case 3:
        if (booking.payments.length === 0) {
          const attendance = "missed" as const;
          await mine.booking.update({ where: { id }, data: { attendance } });
        }
        break;
      case 4:
        if (booking.payments.length === 0 && !booking.attendance) {
          await mine.booking.update({ where: { id }, data: { status: "awaiting_customer" } });
        }
        break;
      case 5:
        if (booking.payments.length === 0 && !booking.attendance) {
          await mine.booking.update({ where: { id }, data: { status: "choose_date" } });
        }
        break;
    }
  }
}

// A mesma regra, escrita de outro jeito: um laço, uma reserva de cada vez
type Row = Awaited<ReturnType<typeof readAll>>[number];
const dateOf = ({ night }: Row) => night.nightDate.toISOString().slice(0, 10);
function addUp(rows: Row[], now: Date) {
  const sum = { receivedCents: 0, toCheckCents: 0, forecastCents: 0 };
  for (const { payments, attendance, status, people, unitPriceCents, night } of rows) {
    const payment = payments.find(({ undoneAt }) => !undoneAt);
    if (payment) sum.receivedCents += payment.amountCents;
    else if (attendance === "missed" || status === "cancelled" || status === "choose_date")
      continue;
    else if (night.startsAt > now) sum.forecastCents += people * unitPriceCents;
    else if (status === "confirmed") sum.toCheckCents += people * unitPriceCents;
  }
  return sum;
}

describe("os números batem", () => {
  it.each(PERIODS)("%s: o total, cada passeio, cada forma e cada semana", async (period) => {
    const { mine, copy } = await visitor();
    await visitor(); // outra cópia, com as mesmas noites: nada dela pode entrar na conta
    await mixUp(mine);
    const now = new Date();
    const answer = await getFinance(copy, period, now);
    const rows = await readAll(mine);
    const inside = (range: { from: string; to: string }) =>
      rows.filter((row) => dateOf(row) >= range.from && dateOf(row) <= range.to);
    const mineOnly = inside(answer.period);

    expect(answer.totals).toMatchObject(addUp(mineOnly, now));
    expect(answer.totals.bookings).toBe(mineOnly.length);
    for (const tour of answer.byTour) {
      const ofTour = mineOnly.filter(({ night }) => night.tour.slug === tour.slug);
      expect(tour).toMatchObject(addUp(ofTour, now));
    }
    for (const { method, receivedCents, payments } of answer.byMethod) {
      const valid = mineOnly
        .flatMap((row) => row.payments)
        .filter((payment) => !payment.undoneAt && payment.method === method);
      expect(receivedCents).toBe(valid.reduce((sum, { amountCents }) => sum + amountCents, 0));
      expect(payments).toBe(valid.length);
    }
    expect(answer.weeks).toHaveLength(11);
    for (const week of answer.weeks) expect(week).toMatchObject(addUp(inside(week), now));

    // As partes somam o total
    const parts = [answer.byTour, answer.byMethod].map((list) =>
      list.reduce((sum, { receivedCents }) => sum + receivedCents, 0),
    );
    expect(parts).toEqual([answer.totals.receivedCents, answer.totals.receivedCents]);
  });

  it("o exemplo tem dinheiro nas três colunas: a comparação não é de zero com zero", async () => {
    const { copy } = await visitor();
    const { weeks } = await getFinance(copy, "month");
    for (const key of ["receivedCents", "toCheckCents", "forecastCents"] as const) {
      expect(weeks.reduce((sum, week) => sum + week[key], 0)).toBeGreaterThan(0);
    }
  });

  it("as reservas a conferir são as mesmas da visão geral", async () => {
    const { cookie, copy } = await visitor();
    const { totals } = await getFinance(copy, "last_60_days");
    const overview = await get("/v1/agenda/overview", cookie);
    expect(totals.toCheck).toBe(overview.body.toCheck);
  });

  it("a marca de paga, na reserva, sempre concorda com os pagamentos", async () => {
    const { mine } = await visitor();
    await mixUp(mine);
    const rows = await readAll(mine);
    for (const { paid, payments } of rows) {
      expect(paid).toBe(payments.some(({ undoneAt }) => !undoneAt));
    }
    expect(new Set(rows.map(({ paid }) => paid)).size).toBe(2);

    // Desfazer sem receber de novo: volta a ficar sem pagamento
    const { id } = rows.find(({ paid }) => paid)!;
    const owner = await mine.user.findFirstOrThrow({ where: { role: "owner" } });
    const data = { undoneAt: new Date(), undoneBy: owner.id };
    await mine.payment.updateMany({ where: { bookingId: id, undoneAt: null }, data });
    expect((await mine.booking.findFirstOrThrow({ where: { id } })).paid).toBe(false);
  });

  it("sem reservas, tudo é zero, e o valor médio não existe", async () => {
    const { mine, copy } = await visitor();
    await db.$executeRaw`TRUNCATE "payments"`;
    await mine.booking.deleteMany({});
    const { totals, byTour } = await getFinance(copy, "month");
    expect(totals).toMatchObject({ receivedCents: 0, averageCents: null, bookings: 0 });
    expect(byTour).toHaveLength(3);
  });
});

describe("quem vê", () => {
  it.each([FINANCE, `${FINANCE}/sheet`])("%s: só a dona", async (path) => {
    expect((await get(path)).status).toBe(401);
    expect((await get(path, (await visitor("guide")).cookie)).status).toBe(403);
    expect((await get(path, (await visitor("customer")).cookie)).status).toBe(403);
    expect((await get(path, (await visitor()).cookie)).status).toBe(200);
  });

  it("um período que não existe é recusado", async () => {
    const { cookie } = await visitor();
    expect((await get(`${FINANCE}?period=century`, cookie)).status).toBe(400);
  });

  it("a planilha soma o mesmo que a tela, e o download entra no registro", async () => {
    const { cookie, copy } = await visitor();
    const sheet = await get(`${FINANCE}/sheet?period=last_60_days`, cookie);
    expect(sheet.headers["content-type"]).toContain("text/csv");
    const rows = sheet.text.trim().split("\r\n").slice(1);
    const total = rows
      .map((row) => row.split(";")[5]!.replaceAll('"', "").replace(",", ""))
      .reduce((sum, cents) => sum + Number(cents), 0);
    const { totals } = await getFinance(copy, "last_60_days");
    expect(total).toBe(totals.receivedCents);
    expect(total).toBeGreaterThan(0);

    const { body } = await get("/v1/activities", cookie);
    expect(body.data[0].text).toBe(`Baixou a planilha do financeiro, com ${rows.length} linhas`);
  });
});
