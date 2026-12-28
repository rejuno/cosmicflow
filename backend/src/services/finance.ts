/*
 * SERVIÇO DO FINANCEIRO. O banco soma; aqui só se arruma a resposta.
 */
import { agencyTime, agencyToday } from "../domain/agencyDay.ts";
import { moneyCell, toCsv } from "../domain/csv.ts";
import { fillWeeks, periodRange, weekRange, type Period } from "../domain/finance.ts";
import { recordDownload } from "../lib/desk.ts";
import { readFinance, readNightsMoney } from "../lib/finance.ts";
import type { Finance } from "../schemas/finance.ts";

const METHODS = ["pix", "card", "cash"] as const;

export async function getFinance(
  workspaceId: string,
  asked: Period,
  now = new Date(),
): Promise<Finance> {
  const today = agencyToday(now);
  const period = periodRange(asked, today);
  const weeks = weekRange(today);
  const { totals, tours, byWeek } = await readFinance({ workspaceId, period, weeks, now });

  const all = totals.find(({ level }) => level === "all")!; // sem reservas, vem zerado
  const { receivedCents, toCheckCents, forecastCents } = all;
  const people = all.people - all.missed;
  const count = (key: "nights" | "cancelledNights") =>
    tours.reduce((sum, tour) => sum + tour[key], 0);

  return {
    period,
    totals: {
      receivedCents,
      toCheckCents,
      forecastCents,
      toCheck: all.toCheck,
      averageCents:
        people > 0 ? Math.round((receivedCents + toCheckCents + forecastCents) / people) : null,
      nights: count("nights"),
      cancelledNights: count("cancelledNights"),
      bookings: all.bookings,
      cancelledBookings: all.cancelled,
      missedPeople: all.missed,
    },
    byTour: tours.map(({ id, slug, name, nights }) => {
      const row = totals.find(({ level, tourId }) => level === "tour" && tourId === id);
      return {
        slug,
        name,
        nights,
        people: row?.people ?? 0,
        receivedCents: row?.receivedCents ?? 0,
        toCheckCents: row?.toCheckCents ?? 0,
        forecastCents: row?.forecastCents ?? 0,
      };
    }),
    byMethod: METHODS.map((method) => {
      const row = totals.find((total) => total.level === "method" && total.method === method);
      return { method, receivedCents: row?.receivedCents ?? 0, payments: row?.payments ?? 0 };
    }),
    weeks: fillWeeks(byWeek, weeks, today),
  };
}

export async function exportFinance(workspaceId: string, actorId: string, asked: Period) {
  const now = new Date();
  const rows = await readNightsMoney(workspaceId, periodRange(asked, agencyToday(now)), now);
  await recordDownload(workspaceId, actorId, "finance", rows.length);
  return toCsv([
    [
      "Data",
      "Horário",
      "Passeio",
      "Guia",
      "Pessoas",
      "Recebido (R$)",
      "A conferir (R$)",
      "Previsto (R$)",
    ],
    ...rows.map((row) => [
      row.date.split("-").reverse().join("/"),
      agencyTime(row.startsAt),
      row.tour,
      row.guide,
      row.people,
      moneyCell(row.receivedCents),
      moneyCell(row.toCheckCents),
      moneyCell(row.forecastCents),
    ]),
  ]);
}
