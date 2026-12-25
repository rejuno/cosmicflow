/*
 * RESERVAS NO BANCO
 * A última vaga: contar e gravar acontecem com a noite trancada. Sem a trava, 20 pedidos juntos
 * contam antes de alguém gravar, e a mesma vaga é vendida várias vezes (decisão 0013).
 */
import { freeSeats, HOLDS_SEAT, refusalFor, type Refusal } from "../domain/bookings.ts";
import { Prisma } from "../generated/prisma/client.ts";
import { inTransaction, workspaceDb } from "./workspaces.ts";

export interface NewBooking {
  workspaceId: string;
  customerId: string;
  nightId: string;
  people: number;
  idempotencyKey: string;
}

export type BookingResult =
  | { status: "created" | "already_created"; id: string }
  | { status: "refused"; reason: Refusal | "not_found" | "key_reused"; freeSeats: number };

const refused = (reason: Refusal | "not_found" | "key_reused", free = 0): BookingResult => ({
  status: "refused",
  reason,
  freeSeats: free,
});

function tryToBook(request: NewBooking, now?: Date): Promise<BookingResult> {
  const { workspaceId, customerId, nightId, people, idempotencyKey } = request;
  return inTransaction(workspaceId, async ({ db, lockNight }) => {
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
        tour: { select: { priceCents: true } },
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

    const { id } = await db.booking.create({
      data: { nightId, customerId, people, idempotencyKey, unitPriceCents: night.tour.priceCents },
      select: { id: true },
    });
    return { status: "created", id };
  });
}

const isDuplicate = (err: unknown) =>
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
