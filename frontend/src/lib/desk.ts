// O que as telas do balcão escrevem sobre uma reserva
import type { Attendance, DeskBooking, Payment, PaymentMethod } from "../services/types";

export const METHODS: Record<PaymentMethod, string> = {
  pix: "Pix",
  card: "Cartão",
  cash: "Dinheiro",
};

type Situation = {
  status: DeskBooking["status"];
  attendance: Attendance | null;
  payment: Payment | null;
  startsAt: string;
};
type Label = { text: string; tone: "good" | "fair" | "poor" };

export function situationOf(booking: Situation, now: Date): Label {
  const { status, attendance, payment, startsAt } = booking;
  if (status === "cancelled") return { text: "Cancelada", tone: "poor" };
  if (status === "awaiting_customer") return { text: "Esperando o cliente", tone: "fair" };
  if (status === "choose_date") return { text: "Escolhendo a data", tone: "fair" };
  if (payment) return { text: `Paga, ${METHODS[payment.method]}`, tone: "good" };
  if (attendance === "missed") return { text: "Faltou", tone: "poor" };
  if (Date.parse(startsAt) <= now.getTime()) return { text: "A conferir", tone: "fair" };
  return attendance === "came"
    ? { text: "Chegou, falta pagar", tone: "fair" }
    : { text: "Confirmada", tone: "good" };
}

// "3" → 3. Um número inválido no endereço vale como a primeira página
export function choosePage(text: string | null): number {
  const page = Number(text);
  return Number.isInteger(page) && page >= 1 && page <= 1000 ? page : 1;
}

export const phoneLink = (number: string) => `tel:${number.replace(/[^\d+]/g, "")}`;
