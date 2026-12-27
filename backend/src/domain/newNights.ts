/*
 * ABRIR NOITES: quais datas e em que horário. Regra pura: o dia de hoje e a hora chegam prontos.
 * Quem está ocupado em cada data não entra aqui: isso só o banco sabe dizer sem errar.
 */
import { addDays, agencyToday } from "./agencyDay.ts";

export const MAX_SEATS = 30; // o banco também confere
export const MAX_WEEKS = 12;
export const MAX_DAYS_AHEAD = 180; // até onde a agenda da dona mostra

// Às 8h não há estrelas: quase sempre é alguém querendo dizer 20h
export const isNightTime = (time: string) => time >= "17:00" || time < "05:00";

// Depois da meia-noite, o relógio já está no dia seguinte, mas a noite é a mesma.
// O Brasil não tem mais horário de verão: Brasília é sempre UTC-3
export function startOf(date: string, time: string): Date {
  const day = time < "12:00" ? addDays(date, 1) : date;
  return new Date(`${day}T${time}:00-03:00`);
}

export type DateProblem = "past" | "too_far";

export function planWeeks(request: { date: string; time: string; weeks: number; now: Date }) {
  const { date, time, weeks, now } = request;
  const nights = Array.from({ length: weeks }, (_, i) => {
    const day = addDays(date, i * 7);
    return { date: day, startsAt: startOf(day, time) };
  });
  const limit = addDays(agencyToday(now), MAX_DAYS_AHEAD);
  let problem: DateProblem | null = null;
  if (startOf(date, time) <= now) problem = "past";
  else if (addDays(date, (weeks - 1) * 7) > limit) problem = "too_far";
  return { nights, problem };
}
