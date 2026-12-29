/*
 * RESERVAS NO BANCO
 * A última vaga: contar e gravar acontecem com a noite trancada. Sem a trava, 20 pedidos juntos
 * contam antes de alguém gravar, e a mesma vaga é vendida várias vezes (decisão 0013).
 */
import {
  bookingCode,
  canCancel,
  cancelAnswer,
  freeSeats,
  HOLDS_SEAT,
  refusalFor,
  type CancelAnswer,
  type Refusal,
} from "../domain/bookings.ts";
import { Prisma } from "../generated/prisma/client.ts";
import type { SkyLevel } from "../domain/skyScore.ts";
import type { TravelersBody } from "../schemas/bookings.ts";
import { record } from "./audit.ts";
import { HttpError } from "./errors.ts";
import { closeLink } from "./reschedule.ts";
import { inTransaction, workspaceDb } from "./workspaces.ts";

export interface NewBooking {
  workspaceId: string;
  customerId: string;
  nightId: string;
  people: number;
  idempotencyKey: string;
  seenPriceCents?: number | undefined;
  // Só quando a equipe reserva por alguém. As regras são as mesmas
  staff?: { actorId: string; newCustomer?: NewCustomer | undefined } | undefined;
}
export interface NewCustomer {
  name: string;
  email: string;
  phone: string;
}

type RefusedFor = Refusal | "not_found" | "key_reused" | "price_changed" | "customer_not_found";

export type BookingResult =
  | { status: "created" | "already_created"; id: string }
  | { status: "refused"; reason: RefusedFor; freeSeats: number };

const refused = (reason: RefusedFor, free = 0): BookingResult => ({
  status: "refused",
  reason,
  freeSeats: free,
});

function tryToBook(request: NewBooking, now?: Date): Promise<BookingResult> {
  const { workspaceId, customerId, nightId, people, idempotencyKey, seenPriceCents, staff } =
    request;
  return inTransaction(workspaceId, async ({ db, lockNight, lockPerson }) => {
    // Antes de qualquer leitura: o que for lido daqui em diante não muda até o fim
    await lockNight(nightId);

    const same = await db.booking.findFirst({ where: { customerId, idempotencyKey } });
    if (same) {
      return same.nightId === nightId && same.people === people
        ? { status: "already_created", id: same.id }
        : refused("key_reused");
    }

    const night = await db.night.findFirst({
      where: { id: nightId },
      select: {
        status: true,
        startsAt: true,
        seats: true,
        nightDate: true,
        tour: { select: { name: true, priceCents: true } },
        bookings: {
          where: { status: { in: HOLDS_SEAT } },
          select: { people: true, customerId: true },
        },
      },
    });
    if (!night) return refused("not_found");

    const free = freeSeats(night.seats, night.bookings);
    const alreadyBooked = night.bookings.some((b) => b.customerId === customerId);
    // A hora é lida depois da espera pela trava: o passeio pode ter começado nesse meio-tempo
    const at = now ?? new Date();
    const reason = refusalFor({ now: at, people, night, freeSeats: free, alreadyBooked });
    if (reason) return refused(reason, free);
    // A dona mudou o preço com a tela da pessoa aberta: ninguém reserva por um valor que não viu
    if (seenPriceCents !== undefined && seenPriceCents !== night.tour.priceCents) {
      return refused("price_changed", free);
    }

    if (staff?.newCustomer) {
      // Na mesma transação: sem a reserva, a ficha também não fica. A pessoa cria a senha depois,
      // em "Esqueci minha senha"
      await db.user.create({ data: { id: customerId, ...staff.newCustomer, role: "customer" } });
    } else {
      // Trancada: quem apaga a conta no mesmo instante espera, e vê esta reserva
      await lockPerson(customerId);
      const customer = await db.user.findFirst({
        where: { id: customerId, active: true, ...(staff && { role: "customer" }) },
      });
      if (!customer) return refused("customer_not_found");
    }

    const { id } = await db.booking.create({
      data: { nightId, customerId, people, idempotencyKey, unitPriceCents: night.tour.priceCents },
      select: { id: true },
    });
    // Na mesma transação: ou ficam a reserva e a mensagem, ou nenhuma das duas (decisão 0014)
    await db.message.create({
      data: { kind: "booking_confirmed", userId: customerId, bookingId: id },
    });
    if (staff) {
      const date = night.nightDate.toISOString().slice(0, 10);
      const details = { code: bookingCode(id), tour: night.tour.name, date, people };
      await record(db, staff.actorId, { kind: "booking_made", details });
    }
    return { status: "created", id };
  });
}

export const isDuplicate = (err: unknown) =>
  err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";

export async function createBooking(request: NewBooking, now?: Date): Promise<BookingResult> {
  try {
    return await tryToBook(request, now);
  } catch (err) {
    if (!isDuplicate(err)) throw err;
    // A mesma chave em duas noites, no mesmo instante: a trava é por noite, e quem barrou foi o
    // índice único. Na segunda vez, a outra reserva já aparece, e a resposta sai certa
    return tryToBook(request, now);
  }
}

const COLUMNS = {
  id: true,
  status: true,
  people: true,
  unitPriceCents: true,
  createdAt: true,
  night: {
    select: {
      id: true,
      nightDate: true,
      startsAt: true,
      guide: { select: { name: true } },
      tour: {
        select: { slug: true, name: true, place: { select: { name: true, city: true } } },
      },
    },
  },
} as const;

const DETAIL_COLUMNS = {
  ...COLUMNS,
  nightId: true,
  guideNote: true,
  cancelledAt: true,
  cancelReason: true,
  attendance: true,
  travelers: { select: { name: true }, orderBy: { position: "asc" } },
  customer: { select: { emergencyContactName: true, emergencyContactPhone: true } },
  night: {
    select: {
      ...COLUMNS.night.select,
      tour: {
        select: {
          slug: true,
          name: true,
          place: { select: { name: true, city: true, latitude: true, longitude: true } },
        },
      },
    },
  },
} as const;

// De quem é a reserva. Toda consulta usa os três juntos
export interface OwnBooking {
  workspaceId: string;
  customerId: string;
  id: string;
}

export function findBookingDetail({ workspaceId, customerId, id }: OwnBooking) {
  return workspaceDb(workspaceId).booking.findFirst({
    where: { id, customerId },
    select: DETAIL_COLUMNS,
  });
}

// A nota chega pronta: esperar a previsão com a noite trancada seguraria quem quer reservar.
// Aqui a regra é conferida de novo, com a reserva como ela está agora
export function cancelBooking(
  { workspaceId, customerId, id }: OwnBooking,
  nightId: string,
  sky: SkyLevel | null,
  now: Date,
): Promise<CancelAnswer> {
  return inTransaction(workspaceId, async ({ db, lockNight }) => {
    await lockNight(nightId);
    const booking = await db.booking.findFirst({
      where: { id, customerId, nightId },
      select: { status: true, attendance: true, night: { select: { startsAt: true } } },
    });
    if (!booking) throw new HttpError(409, "Sua reserva mudou agora há pouco. Confira de novo.");

    const { status, night, attendance } = booking;
    const checkedIn = attendance !== null;
    const answer = cancelAnswer({ now, startsAt: night.startsAt, status, sky, checkedIn });
    if (canCancel(answer)) {
      const cancelReason = answer === "bad_sky" ? "sky" : "customer";
      await db.booking.update({
        where: { id },
        data: { status: "cancelled", cancelledAt: now, cancelReason },
      });
      await closeLink(db, id, "cancelled", now); // se havia uma remarcação esperando resposta
      await db.message.create({
        data: { kind: "booking_cancelled", userId: customerId, bookingId: id },
      });
    }
    return answer;
  });
}

// O contato de emergência é da pessoa, e vale para todas as viagens dela
export function saveTravelers(
  { workspaceId, customerId, id }: OwnBooking,
  body: TravelersBody,
): Promise<void> {
  const { travelers, guideNote, emergencyContactName, emergencyContactPhone } = body;
  return inTransaction(workspaceId, async ({ db }) => {
    // Escrever na reserva primeiro faz dois envios juntos esperarem a vez
    await db.booking.update({ where: { id, customerId }, data: { guideNote: guideNote || null } });
    await db.traveler.deleteMany({ where: { bookingId: id } });
    await db.traveler.createMany({
      data: travelers.map((name, position) => ({ bookingId: id, position, name })),
    });
    await db.user.update({
      where: { id: customerId },
      data: {
        emergencyContactName: emergencyContactName ?? null,
        emergencyContactPhone: emergencyContactPhone ?? null,
      },
    });
  });
}

// As duas consultas pedem o cliente: sem ele, daria para abrir a reserva de outra pessoa pelo id
export function findBooking(workspaceId: string, customerId: string, id: string) {
  return workspaceDb(workspaceId).booking.findFirst({
    where: { id, customerId },
    select: COLUMNS,
  });
}

export function findBookings(workspaceId: string, customerId: string) {
  return workspaceDb(workspaceId).booking.findMany({
    where: { customerId },
    select: COLUMNS,
    orderBy: [{ night: { startsAt: "desc" } }, { id: "asc" }],
    take: 100,
  });
}
