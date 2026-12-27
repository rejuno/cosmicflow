// REGRAS DE TELA DAS RESERVAS: puras, sem relógio (o dia de hoje chega por parâmetro)
import type { Booking } from "../services/types";

// Curto para ler em voz alta no dia do passeio
export const bookingCode = (id: string) => id.slice(0, 8).toUpperCase();

export const STATUS_NAMES: Record<Booking["status"], string> = {
  confirmed: "Confirmada",
  awaiting_customer: "Falta a sua resposta",
  choose_date: "Escolha outra data",
  cancelled: "Cancelada",
};

// Próximas: a mais perto primeiro. Anteriores: passadas ou canceladas, a mais recente primeiro
export function splitBookings(bookings: Booking[], today: string) {
  const byDate = [...bookings].sort((a, b) => a.night.startsAt.localeCompare(b.night.startsAt));
  // Quem ainda escolhe a data tem uma viagem pela frente, mesmo com a noite antiga já passada
  const isNext = ({ status, night }: Booking) =>
    status === "choose_date" || (status !== "cancelled" && night.date >= today);
  return {
    next: byDate.filter(isNext),
    previous: byDate.filter((booking) => !isNext(booking)).reverse(),
  };
}

// A agência mudou a noite, e a pessoa ainda não respondeu
export const waitsAnswer = ({ status }: Pick<Booking, "status">) =>
  status === "awaiting_customer" || status === "choose_date";

const ONE_DAY = 24 * 60 * 60 * 1000;

// null: já passou
export function countdown(date: string, today: string): string | null {
  const days = Math.round((Date.parse(date) - Date.parse(today)) / ONE_DAY);
  if (days < 0) return null;
  if (days === 0) return "É hoje";
  return days === 1 ? "É amanhã" : `Faltam ${days} dias`;
}

// "Casaco, lanterna com luz vermelha e repelente." → três itens para marcar
export const packingItems = (bring: string) =>
  bring
    .replace(/\.$/, "")
    .split(/, | e /)
    .map((item) => item[0].toUpperCase() + item.slice(1));
