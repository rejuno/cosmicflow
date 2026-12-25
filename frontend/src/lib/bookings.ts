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
  const isNext = ({ status, night }: Booking) => status !== "cancelled" && night.date >= today;
  return {
    next: byDate.filter(isNext),
    previous: byDate.filter((booking) => !isNext(booking)).reverse(),
  };
}
