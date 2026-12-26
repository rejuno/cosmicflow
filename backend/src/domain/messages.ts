/*
 * AS MENSAGENS: o texto de cada e-mail e quando tentar de novo. Regra pura.
 */
import type { BookingStatus, MessageKind } from "../generated/prisma/enums.ts";
import { freeCancelUntil } from "./bookings.ts";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

// Quanto esperar depois de cada falha. Acabou a lista, desistimos: são 6 tentativas em 15 horas
const WAITS = [MINUTE, 5 * MINUTE, 30 * MINUTE, 2 * HOUR, 12 * HOUR];

export function nextAttempt(attempts: number, now: Date): Date | null {
  const wait = WAITS[attempts - 1];
  return wait === undefined ? null : new Date(now.getTime() + wait);
}

// A confirmação pode atrasar, e a pessoa cancelar antes. Avisar que está confirmada seria mentira
export const stillMakesSense = (kind: MessageKind, status: BookingStatus) =>
  (kind === "booking_cancelled") === (status === "cancelled");

export interface BookingFacts {
  bookingId: string;
  customerName: string;
  tourName: string;
  placeName: string;
  guideName: string;
  startsAt: Date;
  people: number;
  totalCents: number;
}

const inBrasilia = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...options });
const DAY = inBrasilia({ weekday: "long", day: "numeric", month: "long" });
const TIME = inBrasilia({ hour: "2-digit", minute: "2-digit" });
const PRICE = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

const when = (instant: Date) => `${DAY.format(instant)}, às ${TIME.format(instant)}`;

export function bookingEmail(
  kind: MessageKind,
  facts: BookingFacts,
  siteUrl: string,
  now: Date,
): { subject: string; text: string } {
  const { bookingId, tourName, startsAt, people } = facts;
  const code = bookingId.slice(0, 8).toUpperCase(); // o mesmo código que aparece no site
  const hello = `Olá, ${facts.customerName.split(" ")[0]}!`;
  const trip = `${siteUrl}/trilha-celeste/conta/viagem?reserva=${bookingId}`;

  if (kind === "booking_cancelled") {
    return {
      subject: `Reserva cancelada: ${tourName}`,
      text: [
        hello,
        `Sua reserva ${code} foi cancelada: ${tourName}, ${when(startsAt)}. Nada foi cobrado.`,
        `Quer escolher outra noite? ${siteUrl}/trilha-celeste/passeios`,
        "Trilha Celeste",
      ].join("\n\n"),
    };
  }

  const deadline = freeCancelUntil(startsAt);
  return {
    subject: `Reserva confirmada: ${tourName}`,
    text: [
      hello,
      "Sua noite de estrelas está reservada.",
      [
        `Reserva: ${code}`,
        `Passeio: ${tourName}`,
        `Quando: ${when(startsAt)}`,
        `Onde: ${facts.placeName}`,
        `Guia: ${facts.guideName}`,
        `Pessoas: ${people}`,
        `Total: ${PRICE.format(facts.totalCents / 100)}, pago no dia, com o guia`,
      ].join("\n"),
      deadline > now
        ? `Dá para cancelar sem custo até ${when(deadline)}.`
        : "Faltam menos de 48 horas: só dá para cancelar pelo site se a previsão for de céu fechado.",
      `Roteiro, ponto de encontro e o que levar: ${trip}`,
      "Trilha Celeste",
    ].join("\n\n"),
  };
}
