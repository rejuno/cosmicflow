/*
 * CANCELAR OU REMARCAR UMA NOITE, NO BANCO (decisão 0020)
 * Tudo acontece com as noites trancadas: a que sai e a que recebe o grupo. Ou muda tudo, ou nada.
 */
import { randomUUID } from "node:crypto";
import {
  bookingCode,
  freeSeats,
  HOLDS_SEAT,
  refusalFor,
  type Refusal,
} from "../domain/bookings.ts";
import { can } from "../domain/permissions.ts";
import {
  answerBy,
  linkExpiry,
  linkProblem,
  nextStatus,
  nightCancelRefusal,
  type BookingEvent,
  type LinkProblem,
  type NightCancelRefusal,
} from "../domain/reschedule.ts";
import type {
  BookingStatus,
  LinkOutcome,
  MessageKind,
  NightCancelReason,
} from "../generated/prisma/enums.ts";
import type { Me } from "../schemas/account.ts";
import type { Answered, OfferAnswer } from "../schemas/reschedule.ts";
import { VALID_PAYMENT } from "./agenda.ts";
import { record } from "./audit.ts";
import type { Db } from "./db.ts";
import { errorMessage } from "./errors.ts";
import { closeSwap, tellGuide } from "./fieldWork.ts";
import { hashCode, linkCode } from "./linkCode.ts";
import { log } from "./log.ts";
import { inTransaction, workspaceDb, type WorkspaceDb } from "./workspaces.ts";

const dateOf = (night: { nightDate: Date }) => night.nightDate.toISOString().slice(0, 10);

/* PEÇAS. Todas recebem o db da transação */

// Uma passagem fora do desenho é um erro nosso: desfaz a transação inteira
function moveTo(status: BookingStatus, event: BookingEvent): BookingStatus {
  const next = nextStatus(status, event);
  if (!next) throw new Error(`Uma reserva ${status} não aceita ${event}`);
  return next;
}

export async function closeLink(
  db: WorkspaceDb,
  bookingId: string,
  outcome: LinkOutcome,
  now: Date,
): Promise<void> {
  await db.rescheduleLink.updateMany({
    where: { bookingId, closedAt: null },
    data: { closedAt: now, outcome },
  });
}

interface NewLink {
  bookingId: string;
  customerId: string;
  fromNightId: string;
  toNightId: string | null;
}

// Cada aviso existe uma vez por reserva: o novo toma o lugar do antigo, com outro id (decisão 0014)
async function tell(
  db: WorkspaceDb,
  kind: MessageKind,
  bookings: { id: string; customerId: string }[],
): Promise<void> {
  await db.message.deleteMany({ where: { kind, bookingId: { in: bookings.map(({ id }) => id) } } });
  await db.message.createMany({
    data: bookings.map(({ id, customerId }) => ({ kind, userId: customerId, bookingId: id })),
  });
}

async function askCustomers(db: WorkspaceDb, links: NewLink[], now: Date): Promise<void> {
  const kind = links[0]?.toNightId ? "night_moved" : "night_cancelled";
  await db.rescheduleLink.createMany({
    data: links.map(({ bookingId, fromNightId, toNightId }) => {
      const id = randomUUID();
      const tokenHash = hashCode(linkCode(id));
      const expiresAt = linkExpiry(now);
      return { id, bookingId, fromNightId, toNightId, tokenHash, createdAt: now, expiresAt };
    }),
  });
  const people = links.map(({ bookingId, customerId }) => ({ id: bookingId, customerId }));
  await tell(db, kind, people);
}

/* A AGÊNCIA CANCELA A NOITE */

export type NightCancelled =
  | { status: "not_found" }
  | { status: "not_yours" }
  | { status: "refused"; reason: NightCancelRefusal; freeSeats: number; people: number }
  | { status: "done"; notified: number };

interface NightCancel {
  workspaceId: string;
  actor: Me;
  id: string;
  reason: NightCancelReason;
  moveTo?: string | undefined; // sem noite nova, cada cliente escolhe
}

export function cancelNight(request: NightCancel, now?: Date): Promise<NightCancelled> {
  const { workspaceId, actor, id, reason, moveTo: targetId } = request;
  return inTransaction(workspaceId, async ({ db, lockNights }): Promise<NightCancelled> => {
    await lockNights(targetId ? [id, targetId] : [id]);
    const night = await db.night.findFirst({
      where: { id },
      select: {
        status: true,
        startsAt: true,
        nightDate: true,
        guideId: true,
        tourId: true,
        tour: { select: { name: true } },
        bookings: {
          where: { status: { in: HOLDS_SEAT } },
          select: {
            id: true,
            status: true,
            people: true,
            customerId: true,
            attendance: true,
            payments: VALID_PAYMENT,
          },
        },
      },
    });
    if (!night) return { status: "not_found" };
    if (!can(actor, "nights:change", night)) return { status: "not_yours" };

    const at = now ?? new Date();
    // O preço combinado continua valendo, por isso a noite nova é do mesmo passeio
    const target =
      targetId && targetId !== id
        ? await db.night.findFirst({
            where: { id: targetId, tourId: night.tourId, status: "open", startsAt: { gt: at } },
            select: {
              nightDate: true,
              seats: true,
              bookings: {
                where: { status: { in: HOLDS_SEAT } },
                select: { people: true, customerId: true },
              },
            },
          })
        : null;
    const free = target ? freeSeats(target.seats, target.bookings) : 0;
    const people = night.bookings.reduce((sum, booking) => sum + booking.people, 0);
    const refusal = nightCancelRefusal({
      now: at,
      night,
      group: night.bookings.map(({ attendance, payments, ...booking }) => ({
        ...booking,
        checkedIn: attendance !== null || payments.length > 0,
      })),
      target: target
        ? { freeSeats: free, customerIds: target.bookings.map(({ customerId }) => customerId) }
        : targetId
          ? "missing"
          : undefined,
    });
    if (refusal) return { status: "refused", reason: refusal, freeSeats: free, people };

    await db.night.update({ where: { id }, data: { status: "cancelled", cancelReason: reason } });
    await closeSwap(db, id, "night_cancelled", at);
    await tellGuide(db, "night_updated", {
      nightId: id,
      guideId: night.guideId,
      actorId: actor.id,
    });
    const event = target ? "agency_moves" : "night_cancelled";
    const bookingId = { in: night.bookings.map((booking) => booking.id) };
    // Uma confirmação ou um horário novo que ainda não saíram falariam da noite que caiu
    await db.message.deleteMany({
      where: { bookingId, status: "pending", kind: { in: ["booking_confirmed", "night_changed"] } },
    });
    for (const booking of night.bookings) {
      await closeLink(db, booking.id, "replaced", at);
      const status = moveTo(booking.status, event);
      const nightId = target && targetId ? targetId : id;
      await db.booking.update({ where: { id: booking.id }, data: { status, nightId } });
    }
    if (night.bookings.length > 0) {
      const links = night.bookings.map((booking) => ({
        bookingId: booking.id,
        customerId: booking.customerId,
        fromNightId: id,
        toNightId: target && targetId ? targetId : null,
      }));
      await askCustomers(db, links, at);
    }
    const details = {
      tour: night.tour.name,
      date: dateOf(night),
      reason,
      movedTo: target && dateOf(target),
      bookings: night.bookings.length,
    };
    await record(db, actor.id, { kind: "night_cancelled", details });
    return { status: "done", notified: night.bookings.length };
  });
}

// Quantas pessoas mudam de noite, e quem é cada uma: para a tela dizer onde o grupo cabe
export function findNightGroup(workspaceId: string, id: string) {
  return workspaceDb(workspaceId).night.findFirst({
    where: { id },
    select: {
      guideId: true,
      tour: { select: { slug: true } },
      bookings: {
        where: { status: { in: HOLDS_SEAT } },
        select: { people: true, customerId: true },
      },
    },
  });
}

export async function findNightsOf(
  workspaceId: string,
  customerIds: string[],
  now: Date,
): Promise<Map<string, number>> {
  const rows = await workspaceDb(workspaceId).booking.findMany({
    where: {
      customerId: { in: customerIds },
      status: { in: HOLDS_SEAT },
      night: { startsAt: { gt: now } },
    },
    select: { nightId: true },
  });
  const nights = new Map<string, number>();
  for (const { nightId } of rows) nights.set(nightId, (nights.get(nightId) ?? 0) + 1);
  return nights;
}

/* O CLIENTE RESPONDE */

const OFFER = {
  id: true,
  status: true,
  people: true,
  unitPriceCents: true,
  customerId: true,
  nightId: true,
  night: {
    select: {
      tourId: true,
      tour: { select: { slug: true, name: true, place: { select: { name: true } } } },
    },
  },
  links: {
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      expiresAt: true,
      outcome: true,
      fromNight: { select: { nightDate: true, startsAt: true, cancelReason: true } },
      toNight: {
        select: {
          id: true,
          nightDate: true,
          startsAt: true,
          guide: { select: { name: true } },
        },
      },
    },
  },
} as const;

// Qual pedido de resposta. Pelo login, vale o mais novo da reserva. Pelo e-mail, o do código
export interface OfferKey {
  workspaceId: string;
  bookingId: string;
  customerId?: string;
  linkId?: string;
}

// O código só abre a própria reserva. É a única consulta daqui que olha todas as cópias:
// quem chega pelo e-mail não entrou em nenhuma
export async function findOfferByCode(db: Db, code: string): Promise<OfferKey | null> {
  const link = await db.rescheduleLink.findUnique({
    where: { tokenHash: hashCode(code) },
    select: { id: true, workspaceId: true, bookingId: true },
  });
  return link && { workspaceId: link.workspaceId, bookingId: link.bookingId, linkId: link.id };
}

async function readOffer(db: WorkspaceDb, { bookingId, customerId, linkId }: OfferKey) {
  const booking = await db.booking.findFirst({
    where: { id: bookingId, ...(customerId && { customerId }) },
    select: OFFER,
  });
  const link = linkId ? booking?.links.find(({ id }) => id === linkId) : booking?.links[0];
  return booking && link ? { booking, link } : null;
}
export const findOffer = (key: OfferKey) => readOffer(workspaceDb(key.workspaceId), key);
export type Offer = NonNullable<Awaited<ReturnType<typeof findOffer>>>;

export type OfferResult =
  | { status: "no_offer" }
  | { status: "changed" }
  | { status: "link"; problem: LinkProblem }
  | { status: "night"; reason: Refusal | "not_found"; freeSeats: number }
  | { status: "done"; answered: Answered };

export async function answerOffer(
  key: OfferKey,
  answer: OfferAnswer,
  now?: Date,
): Promise<OfferResult> {
  const { workspaceId, bookingId } = key;
  const seen = await findOffer(key);
  if (!seen) return { status: "no_offer" };
  const chosenId = answer.answer === "choose" ? answer.nightId : null;

  return inTransaction(workspaceId, async ({ db, lockNights }): Promise<OfferResult> => {
    // Dois cliques no mesmo link esperam aqui, na mesma noite: o segundo já o encontra usado
    await lockNights(chosenId ? [seen.booking.nightId, chosenId] : [seen.booking.nightId]);
    const offer = await readOffer(db, key);
    if (!offer) return { status: "no_offer" };
    const { booking, link } = offer;
    const at = now ?? new Date();
    const problem = linkProblem(link, at);
    if (problem) return { status: "link", problem };
    // A agência moveu a reserva enquanto esperávamos: a noite trancada não é mais a dela
    if (booking.nightId !== seen.booking.nightId) return { status: "changed" };

    if (chosenId) {
      const night = await db.night.findFirst({
        where: { id: chosenId, tourId: booking.night.tourId },
        select: {
          status: true,
          startsAt: true,
          seats: true,
          bookings: {
            // A própria reserva não conta: ela pode estar guardando lugar nesta mesma noite
            where: { status: { in: HOLDS_SEAT }, id: { not: bookingId } },
            select: { people: true, customerId: true },
          },
        },
      });
      if (!night) return { status: "night", reason: "not_found", freeSeats: 0 };
      const free = freeSeats(night.seats, night.bookings);
      const reason = refusalFor({
        now: at,
        people: booking.people,
        night,
        freeSeats: free,
        alreadyBooked: night.bookings.some((b) => b.customerId === booking.customerId),
      });
      if (reason) return { status: "night", reason, freeSeats: free };
    }

    const { event, outcome } = ANSWERS[answer.answer];
    // Aceitar só existe quando a agência já escolheu uma noite
    if (!nextStatus(booking.status, event)) return { status: "changed" };
    const cancelled = event === "booking_cancelled";
    const { status, night } = await db.booking.update({
      where: { id: bookingId },
      select: { status: true, night: { select: { nightDate: true, startsAt: true } } },
      data: {
        status: moveTo(booking.status, event),
        ...(chosenId && { nightId: chosenId }),
        ...(cancelled && { cancelledAt: at, cancelReason: "customer" as const }),
      },
    });
    await closeLink(db, bookingId, outcome, at);
    await tell(db, cancelled ? "booking_cancelled" : "date_confirmed", [booking]);
    const answered = {
      status,
      night: { date: dateOf(night), startsAt: night.startsAt.toISOString() },
    };
    return { status: "done", answered };
  });
}

const ANSWERS = {
  accept: { event: "customer_accepts", outcome: "accepted" },
  choose: { event: "customer_chooses", outcome: "chosen" },
  cancel: { event: "booking_cancelled", outcome: "cancelled" },
} as const;

/* O PRAZO ACABA */

// Vale o que vier primeiro: os 7 dias ou o começo do passeio. LEAST ignora o que está vazio
export async function nextExpiry(db: Db): Promise<Date | null> {
  const [row] = await db.$queryRaw<{ at: Date | null }[]>`
    SELECT min(least(l.expires_at, n.starts_at)) AS at
    FROM reschedule_links l LEFT JOIN nights n ON n.id = l.to_night_id
    WHERE l.closed_at IS NULL`;
  return row?.at ?? null;
}

// Libera as vagas de quem não respondeu, em todas as cópias. Diz quantas reservas mudaram
export async function expireLinks(db: Db, now: Date): Promise<number> {
  const late = await db.$queryRaw<{ id: string; workspaceId: string; nightId: string }[]>`
    SELECT l.id, l.workspace_id AS "workspaceId", b.night_id AS "nightId"
    FROM reschedule_links l
    JOIN bookings b ON b.id = l.booking_id
    LEFT JOIN nights n ON n.id = l.to_night_id
    WHERE l.closed_at IS NULL AND least(l.expires_at, n.starts_at) <= ${now}
    ORDER BY l.expires_at LIMIT 100`;
  let count = 0;
  for (const { id, workspaceId, nightId } of late) {
    try {
      if (await expireOne(workspaceId, id, nightId, now)) count++;
    } catch (err) {
      // Uma reserva com problema não segura as outras
      log.error(`Prazo do link ${id}: ${errorMessage(err)}`);
    }
  }
  return count;
}

const expireOne = (workspaceId: string, id: string, nightId: string, now: Date) =>
  inTransaction(workspaceId, async ({ db, lockNights }) => {
    await lockNights([nightId]);
    // A pessoa pode ter respondido, ou a dona mudado o horário, enquanto esperávamos
    const link = await db.rescheduleLink.findFirst({
      where: { id, closedAt: null, booking: { nightId } },
      select: {
        expiresAt: true,
        toNight: { select: { startsAt: true } },
        booking: { select: { id: true, status: true, customerId: true } },
      },
    });
    if (!link || now < answerBy(link)) return false;
    const { booking } = link;
    await closeLink(db, booking.id, "expired", now);
    const status = moveTo(booking.status, "deadline_passes");
    await db.booking.update({ where: { id: booking.id }, data: { status } });
    await tell(db, "reschedule_expired", [booking]);
    return true;
  });

/* OUTRO LINK, para quem perdeu o prazo e falou com a agência */

export type NewLinkResult = "done" | "not_found" | "not_waiting" | "still_open";

export async function sendNewLink(
  workspaceId: string,
  actorId: string,
  bookingId: string,
  now?: Date,
): Promise<NewLinkResult> {
  const seen = await findOffer({ workspaceId, bookingId });
  if (!seen) {
    const exists = await workspaceDb(workspaceId).booking.count({ where: { id: bookingId } });
    return exists ? "not_waiting" : "not_found";
  }
  return inTransaction(workspaceId, async ({ db, lockNights }): Promise<NewLinkResult> => {
    await lockNights([seen.booking.nightId]);
    const booking = await db.booking.findFirst({
      where: { id: bookingId, nightId: seen.booking.nightId },
      select: {
        status: true,
        customerId: true,
        links: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            fromNightId: true,
            expiresAt: true,
            outcome: true,
            toNight: { select: { startsAt: true } },
          },
        },
      },
    });
    const last = booking?.links[0];
    if (!booking || !last || !nextStatus(booking.status, "deadline_passes")) return "not_waiting";
    const at = now ?? new Date();
    if (!linkProblem(last, at)) return "still_open";
    // O prazo venceu, mas o carteiro pode ainda não ter passado
    await closeLink(db, bookingId, "expired", at);
    const status = moveTo(booking.status, "deadline_passes");
    await db.booking.update({ where: { id: bookingId }, data: { status } });
    const { customerId } = booking;
    const { fromNightId } = last;
    await askCustomers(db, [{ bookingId, customerId, fromNightId, toNightId: null }], at);
    await record(db, actorId, { kind: "link_sent", details: { code: bookingCode(bookingId) } });
    return "done";
  });
}
