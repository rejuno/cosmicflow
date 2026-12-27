/*
 * REGRAS DA RESERVA. Regra pura: recebe a hora e as contas prontas.
 */
import type { BookingStatus } from "../generated/prisma/enums.ts";
import type { SkyLevel } from "./skyScore.ts";

export const MAX_PEOPLE = 8;

// O código curto que aparece no site, no e-mail e no registro
export const bookingCode = (id: string) => id.slice(0, 8).toUpperCase();

// Só estes estados ocupam vaga (docs/modelo-de-dados.md). O índice único do banco usa os mesmos
export const HOLDS_SEAT: BookingStatus[] = ["confirmed", "awaiting_customer"];

// Nunca negativo, mesmo se a dona diminuir as vagas de uma noite cheia
export function freeSeats(seats: number, bookings: { people: number }[]): number {
  return Math.max(seats - bookings.reduce((sum, { people }) => sum + people, 0), 0);
}

/* CANCELAR (regra 2 de docs/regras.md) */

export const FREE_CANCEL_HOURS = 48;
const HOUR = 60 * 60 * 1000;

export const freeCancelUntil = (startsAt: Date) =>
  new Date(startsAt.getTime() - FREE_CANCEL_HOURS * HOUR);

// Dentro do prazo, a previsão não importa. Depois que o passeio começa, também não
export const cancelDependsOnSky = (startsAt: Date, now: Date) =>
  now > freeCancelUntil(startsAt) && now < startsAt;

export const CANCEL_ANSWERS = [
  "in_time",
  "bad_sky",
  "too_late",
  "sky_unknown",
  "started",
  "already_cancelled",
  "checked_in",
] as const;
export type CancelAnswer = (typeof CANCEL_ANSWERS)[number];

export const canCancel = (answer: CancelAnswer) => answer === "in_time" || answer === "bad_sky";

export function cancelAnswer(request: {
  now: Date;
  startsAt: Date;
  status: BookingStatus;
  sky: SkyLevel | null; // null: a previsão não respondeu
  checkedIn: boolean; // a equipe já marcou presença ou recebeu
}): CancelAnswer {
  const { now, startsAt, status, sky, checkedIn } = request;
  if (status === "cancelled") return "already_cancelled";
  // A agência mudou a noite, e o cliente ainda não aceitou: ele pode sair quando quiser
  if (status !== "confirmed") return "in_time";
  if (now >= startsAt) return "started";
  if (checkedIn) return "checked_in";
  if (!cancelDependsOnSky(startsAt, now)) return "in_time";
  if (sky === null) return "sky_unknown";
  return sky === "poor" ? "bad_sky" : "too_late";
}

export type Refusal = "closed" | "started" | "repeated" | "full";

export function refusalFor(request: {
  now: Date;
  people: number;
  night: { status: "open" | "cancelled"; startsAt: Date };
  freeSeats: number;
  alreadyBooked: boolean;
}): Refusal | null {
  const { night, now, people, freeSeats, alreadyBooked } = request;
  if (night.status !== "open") return "closed";
  if (night.startsAt <= now) return "started";
  if (alreadyBooked) return "repeated";
  if (people > freeSeats) return "full";
  return null;
}
