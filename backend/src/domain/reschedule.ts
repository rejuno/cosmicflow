/*
 * REMARCAR UMA NOITE (regras 4 e 5 de docs/regras.md). Regra pura.
 * Os estados de uma reserva e as passagens entre eles: o que não está neste desenho é recusado.
 */
import type { BookingStatus, LinkOutcome } from "../generated/prisma/enums.ts";

export type BookingEvent =
  | "agency_moves" // a agência já guardou lugar em outra noite
  | "night_cancelled" // a agência cancelou, e o cliente escolhe a data
  | "customer_accepts"
  | "customer_chooses"
  | "deadline_passes"
  | "booking_cancelled";

const NEXT: Record<BookingStatus, Partial<Record<BookingEvent, BookingStatus>>> = {
  confirmed: {
    agency_moves: "awaiting_customer",
    night_cancelled: "choose_date",
    booking_cancelled: "cancelled",
  },
  awaiting_customer: {
    agency_moves: "awaiting_customer", // a nova noite também caiu, e a agência moveu de novo
    night_cancelled: "choose_date",
    customer_accepts: "confirmed",
    customer_chooses: "confirmed",
    deadline_passes: "choose_date",
    booking_cancelled: "cancelled",
  },
  choose_date: {
    customer_chooses: "confirmed",
    deadline_passes: "choose_date",
    booking_cancelled: "cancelled",
  },
  cancelled: {},
};

// null: a passagem não existe
export const nextStatus = (status: BookingStatus, event: BookingEvent): BookingStatus | null =>
  NEXT[status][event] ?? null;

/* O LINK */

const LINK_DAYS = 7;
const DAY = 24 * 60 * 60 * 1000;
export const linkExpiry = (now: Date) => new Date(now.getTime() + LINK_DAYS * DAY);

interface Link {
  expiresAt: Date;
  toNight: { startsAt: Date } | null;
  outcome: LinkOutcome | null;
}

// 7 dias ou até o passeio começar, o que vier primeiro. O horário é o de agora: a dona pode mudá-lo
export function answerBy({ expiresAt, toNight }: Omit<Link, "outcome">): Date {
  return toNight && toNight.startsAt < expiresAt ? toNight.startsAt : expiresAt;
}

export type LinkProblem = "used" | "replaced" | "expired";

export function linkProblem(link: Link, now: Date): LinkProblem | null {
  if (link.outcome === "replaced" || link.outcome === "expired") return link.outcome;
  if (link.outcome) return "used";
  return now >= answerBy(link) ? "expired" : null;
}

/* CANCELAR A NOITE */

export type NightCancelRefusal =
  "closed" | "checked_in" | "target_not_found" | "target_full" | "target_repeated";

interface Group {
  people: number;
  customerId: string;
  checkedIn: boolean;
}

// Tudo ou nada: um cliente que não cabe impede o grupo inteiro de mudar
export function nightCancelRefusal(request: {
  now: Date;
  night: { status: "open" | "cancelled"; startsAt: Date };
  group: Group[];
  // Só quando a agência já escolheu a noite nova. "missing": não existe, não vale ou é de outro passeio
  target?: { freeSeats: number; customerIds: string[] } | "missing" | undefined;
}): NightCancelRefusal | null {
  const { now, night, group, target } = request;
  if (night.status !== "open" || night.startsAt <= now) return "closed";
  if (group.some(({ checkedIn }) => checkedIn)) return "checked_in";
  if (!target) return null;
  if (target === "missing") return "target_not_found";
  if (group.some(({ customerId }) => target.customerIds.includes(customerId))) {
    return "target_repeated";
  }
  const people = group.reduce((sum, booking) => sum + booking.people, 0);
  return people > target.freeSeats ? "target_full" : null;
}
