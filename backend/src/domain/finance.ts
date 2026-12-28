/*
 * OS PERÍODOS DO FINANCEIRO. Regra pura. As contas são do banco (src/lib/finance.ts).
 * Todo valor conta pela data do passeio, não pelo dia em que foi pago.
 */
import { addDays, monthRange } from "./agencyDay.ts";

export const PERIODS = ["month", "last_month", "last_60_days", "next_30_days"] as const;
export type Period = (typeof PERIODS)[number];
export interface Range {
  from: string;
  to: string; // os dois dias contam
}

export function periodRange(period: Period, today: string): Range {
  switch (period) {
    case "month":
      return monthRange(today.slice(0, 7));
    case "last_month":
      return monthRange(addDays(`${today.slice(0, 7)}-01`, -1).slice(0, 7));
    case "last_60_days":
      return { from: addDays(today, -60), to: today };
    case "next_30_days":
      return { from: today, to: addDays(today, 30) };
  }
}

// O gráfico: as 7 semanas que passaram, esta e as 3 que vêm. A semana começa na segunda, como no banco
const WEEKS_BACK = 7;
const WEEKS_AHEAD = 3;

export function weekRange(today: string): Range {
  const sinceMonday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const monday = addDays(today, -sinceMonday);
  return { from: addDays(monday, -7 * WEEKS_BACK), to: addDays(monday, 7 * WEEKS_AHEAD + 6) };
}

export interface Money {
  receivedCents: number;
  toCheckCents: number;
  forecastCents: number;
}
const NOTHING: Money = { receivedCents: 0, toCheckCents: 0, forecastCents: 0 };

// O banco só devolve as semanas que têm reservas. No gráfico, uma semana vazia também aparece
export function fillWeeks(rows: (Money & { from: string })[], { from, to }: Range, today: string) {
  const weeks = [];
  for (let start = from; start <= to; start = addDays(start, 7)) {
    const end = addDays(start, 6);
    const found = rows.find((row) => row.from === start) ?? NOTHING;
    const { receivedCents, toCheckCents, forecastCents } = found;
    weeks.push({
      from: start,
      to: end,
      current: start <= today && today <= end,
      receivedCents,
      toCheckCents,
      forecastCents,
    });
  }
  return weeks;
}
