/*
 * REGRAS DA RESERVA. Regra pura: recebe a hora e as contas prontas.
 */
import type { BookingStatus } from "../generated/prisma/enums.ts";

export const MAX_PEOPLE = 8;

// Só estes estados ocupam vaga (docs/modelo-de-dados.md). O índice único do banco usa os mesmos
export const HOLDS_SEAT: BookingStatus[] = ["confirmed", "awaiting_customer"];

// Nunca negativo, mesmo se a dona diminuir as vagas de uma noite cheia
export function freeSeats(seats: number, bookings: { people: number }[]): number {
  return Math.max(seats - bookings.reduce((sum, { people }) => sum + people, 0), 0);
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
