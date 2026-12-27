/*
 * SERVIÇO DO BALCÃO: reservas, clientes, pagamento e presença. Não conhece o Express.
 * Reservar pela equipe usa a mesma função do site (lib/bookings.ts): as regras são uma só.
 */
import { METHODS } from "../domain/audit.ts";
import { agencyTime } from "../domain/agencyDay.ts";
import { bookingCode } from "../domain/bookings.ts";
import { checkInOpen, summarize } from "../domain/checkIn.ts";
import { moneyCell, toCsv } from "../domain/csv.ts";
import { answerBy, linkProblem } from "../domain/reschedule.ts";
import type { Attendance, PaymentMethod } from "../generated/prisma/enums.ts";
import { createBooking, isDuplicate } from "../lib/bookings.ts";
import {
  cancelForCustomer,
  findCustomer,
  findCustomers,
  findDeskBooking,
  findDeskBookings,
  markAttendance,
  receive,
  recordDownload,
  undoPayment,
  type DeskDetailRow,
  type DeskResult,
  type DeskRow,
} from "../lib/desk.ts";
import { HttpError } from "../lib/errors.ts";
import { sendNewLink } from "../lib/reschedule.ts";
import type { Me } from "../schemas/account.ts";
import type {
  BookingsFilter,
  BookingsQuery,
  CustomersFilter,
  CustomersQuery,
  DeskBooking,
  DeskBookingBody,
  DeskBookingDetail,
  DeskCustomer,
  DeskCustomerDetail,
} from "../schemas/desk.ts";
import { refusal } from "./bookings.ts";
import { wakeCourier } from "./courier.ts";
import { emailIn } from "./team.ts";

// Quem age, e em qual cópia dos dados
export interface Desk {
  workspaceId: string;
  actor: Me;
}

type PaymentRow = DeskRow["payments"][number];
export const toPayment = (row?: PaymentRow) =>
  row
    ? {
        amountCents: row.amountCents,
        method: row.method,
        date: row.createdAt.toISOString(),
        receivedBy: row.receiver.name,
      }
    : null;

// Campo por campo: uma coluna nova na consulta não vai parar na resposta sem querer
function toDeskBooking(row: DeskRow, now: Date): DeskBooking {
  const { id, status, people, unitPriceCents, customer, night } = row;
  const { slug, name, place } = night.tour;
  const date = night.nightDate.toISOString().slice(0, 10);
  return {
    id,
    code: bookingCode(id),
    status,
    people,
    unitPriceCents,
    totalCents: people * unitPriceCents,
    createdAt: row.createdAt.toISOString(),
    customer: {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
    },
    night: {
      id: night.id,
      date,
      startsAt: night.startsAt.toISOString(),
      tour: { slug, name },
      place: { name: place.name, city: place.city },
      guide: { name: night.guide.name },
    },
    attendance: row.attendance,
    payment: toPayment(row.payments[0]),
    checkInOpen: status === "confirmed" && checkInOpen(date, now),
  };
}

const contactOf = (person: {
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
}) =>
  person.emergencyContactName && person.emergencyContactPhone
    ? { name: person.emergencyContactName, phone: person.emergencyContactPhone }
    : null;

/* RESERVAS */

const slice = ({ page, pageSize }: { page: number; pageSize: number }) => ({
  skip: (page - 1) * pageSize,
  take: pageSize,
});

export async function listDeskBookings(
  { workspaceId }: Desk,
  { page, pageSize, ...filter }: BookingsQuery,
) {
  const now = new Date();
  const area = slice({ page, pageSize });
  const { rows, total } = await findDeskBookings(workspaceId, filter, area, now);
  return { data: rows.map((row) => toDeskBooking(row, now)), page, pageSize, total };
}

const notFound = () => new HttpError(404, "Reserva não encontrada");

export async function getDeskBooking(
  { workspaceId }: Pick<Desk, "workspaceId">,
  id: string,
): Promise<DeskBookingDetail> {
  const row = await findDeskBooking(workspaceId, id);
  if (!row) throw notFound();
  const now = new Date();
  const valid = row.payments.filter(({ undoneAt }) => undoneAt === null);
  return {
    ...toDeskBooking({ ...row, payments: valid }, now),
    travelers: row.travelers.map(({ name }) => name),
    guideNote: row.guideNote,
    emergencyContact: contactOf(row.customer),
    cancelledAt: row.cancelledAt && row.cancelledAt.toISOString(),
    cancelReason: row.cancelReason,
    cancellable:
      row.status !== "cancelled" &&
      (row.status === "choose_date" || row.night.startsAt > now) &&
      row.attendance === null,
    reschedule: rescheduleOf(row, now),
    undonePayments: row.payments.flatMap(({ undoneAt, undoer, ...payment }) => {
      const base = toPayment(payment);
      if (!base || !undoneAt) return [];
      return [{ ...base, undoneAt: undoneAt.toISOString(), undoneBy: undoer?.name ?? "" }];
    }),
  };
}

// Só enquanto a reserva espera uma resposta do cliente
function rescheduleOf({ status, links: [link] }: DeskDetailRow, now: Date) {
  if (!link || (status !== "awaiting_customer" && status !== "choose_date")) return null;
  return {
    from: link.fromNight.nightDate.toISOString().slice(0, 10),
    answerBy: answerBy(link).toISOString(),
    expired: linkProblem(link, now) !== null,
  };
}

const EMAIL_TAKEN = "Esse e-mail já tem cadastro. Escolha a pessoa na busca.";

export async function bookForCustomer(
  { workspaceId, actor }: Desk,
  { customerId, name, email, phone, ...booking }: DeskBookingBody,
): Promise<{ isNew: boolean; booking: DeskBookingDetail }> {
  // O esquema já garantiu os três quando não há customerId
  const newCustomer =
    !customerId && name && email && phone
      ? { name, phone, email: emailIn(workspaceId, email) }
      : undefined;
  let result;
  try {
    result = await createBooking({
      ...booking,
      workspaceId,
      // A chave da tentativa vira o id do cliente novo: se a resposta não chegar e o pedido se
      // repetir, o servidor reconhece a pessoa e devolve a reserva que já fez
      customerId: customerId ?? booking.idempotencyKey,
      staff: { actorId: actor.id, newCustomer },
    });
  } catch (err) {
    if (newCustomer && isDuplicate(err)) {
      throw new HttpError(409, EMAIL_TAKEN, { email: EMAIL_TAKEN });
    }
    throw err;
  }
  if (result.status === "refused") throw refusal(result, true);
  wakeCourier();
  return {
    isNew: result.status === "created",
    booking: await getDeskBooking({ workspaceId }, result.id),
  };
}

type Reason = Extract<DeskResult, { status: "refused" }>["reason"];
const REFUSALS: Record<Reason, string> = {
  not_confirmed: "Esta reserva não está confirmada",
  too_early: "Isso só pode ser feito a partir do dia do passeio",
  paid: "Esta reserva já está paga",
  missed: "Quem faltou não paga. Marque a chegada antes.",
  started: "Este passeio já começou",
  checked_in: "A chegada já foi registrada. Desfaça antes de cancelar.",
  no_payment: "Esta reserva não tem pagamento para desfazer",
};

export function checkDesk(result: DeskResult): void {
  switch (result.status) {
    case "not_found":
      throw notFound();
    case "not_yours":
      throw new HttpError(403, "Sua conta não pode fazer isso nesta noite");
    case "refused":
      throw new HttpError(409, REFUSALS[result.reason]);
    case "done":
  }
}

async function answer(desk: Desk, id: string, result: DeskResult): Promise<DeskBookingDetail> {
  checkDesk(result);
  return getDeskBooking(desk, id);
}

// Dois toques no botão: o segundo recebe "já está paga", e só há um pagamento
export const receivePayment = async (desk: Desk, id: string, method: PaymentMethod) =>
  answer(desk, id, await receive({ ...desk, id }, method));

export const undoLastPayment = async (desk: Desk, id: string) =>
  answer(desk, id, await undoPayment({ ...desk, id }));

export const setAttendance = async (desk: Desk, id: string, attendance: Attendance | null) =>
  answer(desk, id, await markAttendance({ ...desk, id }, attendance));

export async function cancelDeskBooking(desk: Desk, id: string): Promise<DeskBookingDetail> {
  const result = await cancelForCustomer({ ...desk, id });
  if (result.status === "done") wakeCourier();
  return answer(desk, id, result);
}

const LINK_REFUSALS = {
  not_waiting: "Esta reserva não espera uma resposta do cliente",
  still_open: "O link que o cliente recebeu ainda vale",
};

// Para quem perdeu o prazo de resposta e falou com a agência
export async function sendAnotherLink(desk: Desk, id: string): Promise<DeskBookingDetail> {
  const result = await sendNewLink(desk.workspaceId, desk.actor.id, id);
  if (result === "not_found") throw notFound();
  if (result !== "done") throw new HttpError(409, LINK_REFUSALS[result]);
  wakeCourier();
  return getDeskBooking(desk, id);
}

/* CLIENTES */

type CustomerRow = Awaited<ReturnType<typeof findCustomers>>["rows"][number];
const toCustomer = (
  { id, name, email, phone, bookings }: CustomerRow,
  now: Date,
): DeskCustomer => ({
  id,
  name,
  email,
  phone,
  ...summarize(bookings, now),
});

export async function listCustomers(
  { workspaceId }: Desk,
  { page, pageSize, ...filter }: CustomersQuery,
) {
  const now = new Date();
  const { rows, total } = await findCustomers(workspaceId, filter, slice({ page, pageSize }));
  return { data: rows.map((row) => toCustomer(row, now)), page, pageSize, total };
}

export async function getCustomer({ workspaceId }: Desk, id: string): Promise<DeskCustomerDetail> {
  const row = await findCustomer(workspaceId, id);
  if (!row) throw new HttpError(404, "Cliente não encontrado");
  const now = new Date();
  return {
    ...toCustomer(row, now),
    city: row.city,
    since: row.createdAt.toISOString(),
    emergencyContact: contactOf(row),
    bookings: row.bookings.map((booking) => toDeskBooking(booking, now)),
  };
}

/* PLANILHAS */

const ALL = { skip: 0, take: 5000 }; // um teto, para uma planilha não derrubar o servidor
const dayCell = (date: string | null) => date && date.split("-").reverse().join("/");
const STATUS = {
  confirmed: "Confirmada",
  awaiting_customer: "Esperando o cliente",
  choose_date: "Escolhendo a data",
  cancelled: "Cancelada",
};
const ATTENDANCE = { came: "Veio", missed: "Faltou" };

export async function exportBookings({ workspaceId, actor }: Desk, filter: BookingsFilter) {
  const now = new Date();
  const { rows } = await findDeskBookings(workspaceId, filter, ALL, now);
  await recordDownload(workspaceId, actor.id, "bookings", rows.length);
  return toCsv([
    [
      "Reserva",
      "Cliente",
      "E-mail",
      "WhatsApp",
      "Passeio",
      "Data",
      "Horário",
      "Guia",
      "Pessoas",
      "Total (R$)",
      "Pago (R$)",
      "Forma",
      "Presença",
      "Situação",
    ],
    ...rows.map((row) => {
      const booking = toDeskBooking(row, now);
      const { customer, night, payment, attendance } = booking;
      return [
        booking.code,
        customer.name,
        customer.email,
        customer.phone,
        night.tour.name,
        dayCell(night.date),
        agencyTime(row.night.startsAt),
        night.guide.name,
        booking.people,
        moneyCell(booking.totalCents),
        moneyCell(payment?.amountCents ?? 0),
        payment ? METHODS[payment.method] : "",
        attendance ? ATTENDANCE[attendance] : "",
        STATUS[booking.status],
      ];
    }),
  ]);
}

export async function exportCustomers({ workspaceId, actor }: Desk, filter: CustomersFilter) {
  const now = new Date();
  const { rows } = await findCustomers(workspaceId, filter, ALL);
  await recordDownload(workspaceId, actor.id, "customers", rows.length);
  return toCsv([
    [
      "Cliente",
      "E-mail",
      "WhatsApp",
      "Passeios feitos",
      "Faltas",
      "Já pagou (R$)",
      "Última visita",
      "Próxima",
    ],
    ...rows.map((row) => {
      const c = toCustomer(row, now);
      const paid = moneyCell(c.paidCents);
      const days = [dayCell(c.lastTrip), dayCell(c.nextTrip)];
      return [c.name, c.email, c.phone, c.trips, c.missed, paid, ...days];
    }),
  ]);
}
