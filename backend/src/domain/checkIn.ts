/*
 * O BALCÃO: receber no local e marcar quem veio. Regra pura (regra 10 de docs/regras.md).
 * Tudo começa no dia do passeio. Um passeio à 1h da manhã é da noite anterior.
 */
import type { Attendance, BookingStatus } from "../generated/prisma/enums.ts";
import { agencyToday } from "./agencyDay.ts";

export const checkInOpen = (nightDate: string, now: Date) => agencyToday(now) >= nightDate;

interface Situation {
  now: Date;
  nightDate: string; // AAAA-MM-DD
  status: BookingStatus;
  attendance: Attendance | null;
  paid: boolean;
}

export type CheckInRefusal = "not_confirmed" | "too_early" | "paid" | "missed";

function notYet({ now, nightDate, status }: Situation): CheckInRefusal | null {
  if (status !== "confirmed") return "not_confirmed";
  return checkInOpen(nightDate, now) ? null : "too_early";
}

export function receiveRefusal(situation: Situation): CheckInRefusal | null {
  const early = notYet(situation);
  if (early) return early;
  if (situation.paid) return "paid";
  return situation.attendance === "missed" ? "missed" : null;
}

// Quem pagou veio: para dizer outra coisa, a dona desfaz o pagamento antes
export function attendanceRefusal(
  situation: Situation,
  wanted: Attendance | null,
): CheckInRefusal | null {
  return notYet(situation) ?? (situation.paid && wanted !== "came" ? "paid" : null);
}

/* A FICHA DO CLIENTE */

interface Visit {
  status: BookingStatus;
  attendance: Attendance | null;
  payments: { amountCents: number }[]; // só os que valem
  night: { nightDate: Date; startsAt: Date };
}

export function summarize(bookings: Visit[], now: Date) {
  const days = (list: Visit[]) =>
    list.map(({ night }) => night.nightDate.toISOString().slice(0, 10)).sort();
  const confirmed = bookings.filter(({ status }) => status === "confirmed");
  const past = confirmed.filter(({ night }) => night.startsAt <= now);
  const went = past.filter(({ attendance }) => attendance !== "missed");
  const ahead = bookings.filter(
    ({ status, night }) =>
      night.startsAt > now && (status === "confirmed" || status === "awaiting_customer"),
  );
  return {
    trips: went.length,
    missed: past.length - went.length,
    paidCents: bookings.flatMap(({ payments }) => payments).reduce((n, p) => n + p.amountCents, 0),
    lastTrip: days(went).at(-1) ?? null,
    nextTrip: days(ahead)[0] ?? null,
  };
}
