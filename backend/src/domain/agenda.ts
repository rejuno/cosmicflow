/*
 * A AGENDA DA AGÊNCIA: os números da visão geral e o que pede uma decisão da dona.
 * Regra pura: recebe as noites já lidas e a hora.
 */
import type { Attendance } from "../generated/prisma/enums.ts";
import { FAIR_SCORE } from "./skyScore.ts";
import type { NightSky } from "../schemas/catalog.ts";

const HOUR = 60 * 60 * 1000;
export const DAYS_AHEAD = 30; // até onde a visão geral olha
export const FEW_BOOKINGS_HOURS = 5 * 24;
export const FEW_BOOKINGS_SHARE = 0.4;

export const DECISIONS = ["closed_sky", "few_bookings"] as const;
export type DecisionKind = (typeof DECISIONS)[number];

type Night = { startsAt: string; seats: number; takenSeats: number; sky: NightSky | null };

interface Bill {
  people: number;
  unitPriceCents: number;
  attendance?: Attendance | null;
  payments?: { amountCents: number }[]; // só os que valem
}

// Quem ocupa vaga paga no dia. O preço é o combinado na reserva, não o da tabela.
// Quem já pagou ou faltou não deve mais nada
export const toReceive = (bookings: Bill[]) =>
  bookings
    .filter(({ attendance, payments }) => attendance !== "missed" && !payments?.length)
    .reduce((sum, { people, unitPriceCents }) => sum + people * unitPriceCents, 0);

export const received = (bookings: Bill[]) =>
  bookings.flatMap(({ payments }) => payments ?? []).reduce((n, p) => n + p.amountCents, 0);

export const countPeople = (bookings: { people: number }[]) =>
  bookings.reduce((sum, { people }) => sum + people, 0);

// Sem previsão não há o que decidir ainda. O limite é o mesmo do alerta, escolhido pela dona
export function decisionFor(night: Night, now: Date, limit = FAIR_SCORE): DecisionKind | null {
  const { sky, takenSeats, seats } = night;
  if (sky?.status !== "available") return null;
  if (sky.score < limit) return takenSeats > 0 ? "closed_sky" : null;
  const hours = (Date.parse(night.startsAt) - now.getTime()) / HOUR;
  const few = takenSeats / seats < FEW_BOOKINGS_SHARE;
  return few && hours <= FEW_BOOKINGS_HOURS ? "few_bookings" : null;
}

// Céu fechado primeiro: há gente para avisar. Depois, da noite mais perto para a mais longe
export function listDecisions<N extends Night>(nights: N[], now: Date, limit?: number) {
  const found = nights.flatMap((night) => {
    const kind = decisionFor(night, now, limit);
    return kind ? [{ kind, night }] : [];
  });
  return found.sort(
    (a, b) =>
      DECISIONS.indexOf(a.kind) - DECISIONS.indexOf(b.kind) ||
      a.night.startsAt.localeCompare(b.night.startsAt),
  );
}
