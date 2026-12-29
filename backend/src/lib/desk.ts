/*
 * O BALCÃO NO BANCO: a lista de reservas, os clientes, receber e marcar presença.
 */
import type { Sheet } from "../domain/audit.ts";
import { bookingCode } from "../domain/bookings.ts";
import { attendanceRefusal, receiveRefusal, type CheckInRefusal } from "../domain/checkIn.ts";
import { can, type Action } from "../domain/permissions.ts";
import { normalizeSearch } from "../domain/search.ts";
import type { Prisma } from "../generated/prisma/client.ts";
import type { Attendance, PaymentMethod } from "../generated/prisma/enums.ts";
import type { Me } from "../schemas/account.ts";
import type { BookingsFilter, CustomersFilter } from "../schemas/desk.ts";
import { VALID_PAYMENT } from "./agenda.ts";
import { record } from "./audit.ts";
import { closeLink } from "./reschedule.ts";
import { inTransaction, workspaceDb, type WorkspaceTransaction } from "./workspaces.ts";

const ROW = {
  id: true,
  status: true,
  people: true,
  unitPriceCents: true,
  createdAt: true,
  attendance: true,
  payments: VALID_PAYMENT,
  customer: { select: { id: true, name: true, email: true, phone: true } },
  night: {
    select: {
      id: true,
      nightDate: true,
      startsAt: true,
      guideId: true,
      guide: { select: { name: true } },
      tour: { select: { slug: true, name: true, place: { select: { name: true, city: true } } } },
    },
  },
} as const;

/* A LISTA */

// A noite passou, e ninguém disse se a pessoa pagou ou faltou
const toCheck = (now: Date): Prisma.BookingWhereInput => ({
  status: "confirmed",
  night: { startsAt: { lte: now } },
  paid: false,
  OR: [{ attendance: null }, { attendance: "came" }],
});

export const countToCheck = (workspaceId: string, now: Date) =>
  workspaceDb(workspaceId).booking.count({ where: toCheck(now) });

const WAITING = { in: ["awaiting_customer" as const, "choose_date" as const] };

// Clientes que ainda não responderam a uma remarcação
export const countWaiting = (workspaceId: string) =>
  workspaceDb(workspaceId).booking.count({ where: { status: WAITING } });

function situationFilter(situation: BookingsFilter["situation"], now: Date) {
  switch (situation) {
    case "all":
      return {};
    case "waiting":
      return { status: WAITING };
    case "to_check":
      return toCheck(now);
    case "confirmed":
    case "cancelled":
      return { status: situation };
  }
}

const matches = (search: string) => {
  // Para o banco, % e _ são curingas: aqui são só letras
  const text = normalizeSearch(search).replace(/[\\%_]/g, "\\$&");
  return text ? { searchText: { contains: text } } : {};
};

const PERIODS = {
  next: (now: Date) => ({ startsAt: { gt: now } }),
  past: (now: Date) => ({ startsAt: { lte: now } }),
  all: () => ({}),
};

// AND: cada filtro fica inteiro, mesmo quando dois falam da noite
function filterBookings({ search, period, situation, tour }: BookingsFilter, now: Date) {
  return {
    AND: [
      situationFilter(situation, now),
      { night: { ...PERIODS[period](now), ...(tour ? { tour: { slug: tour } } : {}) } },
      { customer: matches(search) },
    ],
  } satisfies Prisma.BookingWhereInput;
}

export async function findDeskBookings(
  workspaceId: string,
  filter: BookingsFilter,
  { skip, take }: { skip: number; take: number },
  now: Date,
) {
  const db = workspaceDb(workspaceId);
  const where = filterBookings(filter, now);
  // As próximas, da mais perto para a mais longe. As outras, da mais nova para a mais antiga
  const startsAt = filter.period === "next" ? ("asc" as const) : ("desc" as const);
  const [rows, total] = await Promise.all([
    db.booking.findMany({
      select: ROW,
      where,
      orderBy: [{ night: { startsAt } }, { customer: { name: "asc" } }, { id: "asc" }],
      skip,
      take,
    }),
    db.booking.count({ where }),
  ]);
  return { rows, total };
}
export type DeskRow = Awaited<ReturnType<typeof findDeskBookings>>["rows"][number];

export function findDeskBooking(workspaceId: string, id: string) {
  return workspaceDb(workspaceId).booking.findFirst({
    where: { id },
    select: {
      ...ROW,
      guideNote: true,
      cancelledAt: true,
      cancelReason: true,
      links: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          expiresAt: true,
          outcome: true,
          toNight: { select: { startsAt: true } },
          fromNight: { select: { nightDate: true } },
        },
      },
      travelers: { select: { name: true }, orderBy: { position: "asc" } },
      customer: {
        select: {
          ...ROW.customer.select,
          emergencyContactName: true,
          emergencyContactPhone: true,
        },
      },
      // Todos, também os desfeitos
      payments: {
        select: {
          ...VALID_PAYMENT.select,
          undoneAt: true,
          undoer: { select: { name: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });
}
export type DeskDetailRow = NonNullable<Awaited<ReturnType<typeof findDeskBooking>>>;

export async function findNightOfBooking(workspaceId: string, id: string): Promise<string | null> {
  const select = { nightId: true };
  return (
    (await workspaceDb(workspaceId).booking.findFirst({ where: { id }, select }))?.nightId ?? null
  );
}

/* AS AÇÕES. Cada uma tranca a noite antes de ler: receber e marcar falta juntos não passam os dois */

export type DeskResult =
  | { status: "done" }
  | { status: "not_found" }
  | { status: "not_yours" }
  | { status: "refused"; reason: CheckInRefusal | "started" | "checked_in" | "no_payment" };

const DONE = { status: "done" } as const;
const refused = (reason: Extract<DeskResult, { status: "refused" }>["reason"]) =>
  ({ status: "refused", reason }) as const;

interface DeskAction {
  workspaceId: string;
  actor: Me;
  id: string;
}

const LOCKED = {
  id: true,
  status: true,
  people: true,
  unitPriceCents: true,
  attendance: true,
  customerId: true,
  payments: { where: { undoneAt: null }, select: { id: true, amountCents: true, method: true } },
  night: {
    select: { nightDate: true, startsAt: true, guideId: true, tour: { select: { name: true } } },
  },
} as const;
type LockedBooking = Prisma.BookingGetPayload<{ select: typeof LOCKED }>;

async function onBooking(
  { workspaceId, actor, id }: DeskAction,
  action: Action,
  run: (tx: WorkspaceTransaction, booking: LockedBooking) => Promise<DeskResult>,
): Promise<DeskResult> {
  const found = await workspaceDb(workspaceId).booking.findFirst({
    where: { id },
    select: { nightId: true },
  });
  if (!found) return { status: "not_found" };
  return inTransaction(workspaceId, async (tx) => {
    await tx.lockNight(found.nightId);
    const where = { id, nightId: found.nightId };
    const booking = await tx.db.booking.findFirst({ where, select: LOCKED });
    if (!booking) return { status: "not_found" };
    // Quem guia pode ter mudado agora: vale o que a noite trancada diz
    if (!can(actor, action, booking.night)) return { status: "not_yours" };
    return run(tx, booking);
  });
}

const dateOf = (night: { nightDate: Date }) => night.nightDate.toISOString().slice(0, 10);
const situationOf = ({ status, attendance, payments, night }: LockedBooking, now: Date) => ({
  now,
  status,
  attendance,
  nightDate: dateOf(night),
  paid: payments.length > 0,
});

export function receive(
  request: DeskAction,
  method: PaymentMethod,
  now?: Date,
): Promise<DeskResult> {
  const { actor, id } = request;
  return onBooking(request, "attendance:record", async ({ db }, booking) => {
    const reason = receiveRefusal(situationOf(booking, now ?? new Date()));
    if (reason) return refused(reason);
    // O valor é o combinado na reserva: o pedido não escolhe quanto foi pago
    const amountCents = booking.people * booking.unitPriceCents;
    await db.payment.create({ data: { bookingId: id, amountCents, method, receivedBy: actor.id } });
    await db.booking.update({ where: { id }, data: { attendance: "came" } });
    const details = { code: bookingCode(id), amountCents, method };
    await record(db, actor.id, { kind: "payment_received", details });
    return DONE;
  });
}

// O pagamento continua no banco, com quem desfez e quando
export function undoPayment(request: DeskAction): Promise<DeskResult> {
  const { actor, id } = request;
  return onBooking(request, "attendance:undo", async ({ db }, { payments: [payment] }) => {
    if (!payment) return refused("no_payment");
    const { amountCents, method } = payment;
    await db.payment.update({
      where: { id: payment.id },
      data: { undoneAt: new Date(), undoneBy: actor.id },
    });
    const details = { code: bookingCode(id), amountCents, method };
    await record(db, actor.id, { kind: "payment_undone", details });
    return DONE;
  });
}

export function markAttendance(
  request: DeskAction,
  attendance: Attendance | null,
  now?: Date,
): Promise<DeskResult> {
  const { actor, id } = request;
  const action = attendance === null ? "attendance:undo" : "attendance:record";
  return onBooking(request, action, async ({ db }, booking) => {
    const reason = attendanceRefusal(situationOf(booking, now ?? new Date()), attendance);
    if (reason) return refused(reason);
    if (booking.attendance === attendance) return DONE;
    await db.booking.update({ where: { id }, data: { attendance } });
    const details = { code: bookingCode(id), attendance };
    await record(db, actor.id, { kind: "attendance_marked", details });
    return DONE;
  });
}

// A pedido do cliente. O prazo de 48 horas é do site: depois dele, quem decide é a agência
export function cancelForCustomer(request: DeskAction, now?: Date): Promise<DeskResult> {
  const { actor, id } = request;
  return onBooking(request, "bookings:manage", async ({ db }, booking) => {
    const at = now ?? new Date();
    if (booking.status === "cancelled") return DONE;
    // Quem ainda escolhe a data está preso a uma noite que caiu: o horário dela não importa
    const choosing = booking.status === "choose_date";
    if (!choosing && booking.night.startsAt <= at) return refused("started");
    if (booking.attendance) return refused("checked_in");
    await db.booking.update({
      where: { id },
      data: { status: "cancelled", cancelledAt: at, cancelReason: "agency" },
    });
    await closeLink(db, id, "cancelled", at);
    await db.message.create({
      data: { kind: "booking_cancelled", userId: booking.customerId, bookingId: id },
    });
    const { night, people } = booking;
    const details = { code: bookingCode(id), tour: night.tour.name, date: dateOf(night), people };
    await record(db, actor.id, { kind: "booking_cancelled", details });
    return DONE;
  });
}

/* CLIENTES */

const VISITS = {
  select: {
    status: true,
    attendance: true,
    payments: { where: { undoneAt: null }, select: { amountCents: true } },
    night: { select: { nightDate: true, startsAt: true } },
  },
} as const;

export async function findCustomers(
  workspaceId: string,
  { search, order }: CustomersFilter,
  { skip, take }: { skip: number; take: number },
) {
  const db = workspaceDb(workspaceId);
  const where = { role: "customer" as const, erasedAt: null, ...matches(search) };
  const [rows, total] = await Promise.all([
    db.user.findMany({
      select: { id: true, name: true, email: true, phone: true, bookings: VISITS },
      where,
      orderBy: [order === "name" ? { name: "asc" } : { createdAt: "desc" }, { id: "asc" }],
      skip,
      take,
    }),
    db.user.count({ where }),
  ]);
  return { rows, total };
}

export function findCustomer(workspaceId: string, id: string) {
  return workspaceDb(workspaceId).user.findFirst({
    where: { id, role: "customer", erasedAt: null },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      city: true,
      createdAt: true,
      emergencyContactName: true,
      emergencyContactPhone: true,
      bookings: { select: ROW, orderBy: [{ night: { startsAt: "desc" } }, { id: "asc" }] },
    },
  });
}

export const recordDownload = (workspaceId: string, actorId: string, sheet: Sheet, rows: number) =>
  record(workspaceDb(workspaceId), actorId, {
    kind: "sheet_downloaded",
    details: { sheet, rows },
  });
