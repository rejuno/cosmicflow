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

interface Situation {
  kind: MessageKind;
  createdAt: Date;
  user: { active: boolean; emailVerified: boolean };
  booking: { status: BookingStatus } | null;
}

// Entre o pedido e o envio, algo pode ter mudado. Avisar que uma reserva cancelada
// está confirmada seria mentira
export function stillMakesSense(message: Situation, now: Date): boolean {
  const { kind, createdAt, user, booking } = message;
  switch (kind) {
    case "booking_confirmed":
    case "night_changed":
      return booking !== null && booking.status !== "cancelled";
    case "booking_cancelled":
      return booking?.status === "cancelled";
    case "password_reset":
      // Depois de uma hora, um link que a pessoa já esqueceu só assusta
      return user.active && now.getTime() - createdAt.getTime() < HOUR;
    case "password_changed":
      return true;
    case "email_confirmation":
    case "team_invite":
      return user.active && !user.emailVerified;
  }
}

export type BookingKind = "booking_confirmed" | "booking_cancelled" | "night_changed";
export type AccountKind = Exclude<MessageKind, BookingKind>;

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

const greet = (name: string) => `Olá, ${name.split(" ")[0]}!`;

export function bookingEmail(
  kind: BookingKind,
  facts: BookingFacts,
  siteUrl: string,
  now: Date,
): { subject: string; text: string } {
  const { bookingId, tourName, startsAt, people } = facts;
  const code = bookingId.slice(0, 8).toUpperCase(); // o mesmo código que aparece no site
  const hello = greet(facts.customerName);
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
  if (kind === "night_changed") {
    return {
      subject: `Novo horário: ${tourName}`,
      text: [
        hello,
        `O horário do seu passeio mudou. Agora ele começa ${when(startsAt)}.`,
        `A reserva ${code} continua valendo, com o mesmo preço e o mesmo ponto de encontro: ${facts.placeName}.`,
        deadline > now
          ? `Não dá para você nesse horário? Cancele sem custo até ${when(deadline)}: ${trip}`
          : `Não dá para você nesse horário? Fale com a agência. Os detalhes estão aqui: ${trip}`,
        "Trilha Celeste",
      ].join("\n\n"),
    };
  }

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

// O código vai depois do "#": essa parte o navegador não manda para servidor nenhum,
// então ela não aparece em registros de acesso
export function accountEmail(
  kind: AccountKind,
  name: string,
  siteUrl: string,
  code = "",
): { subject: string; text: string } {
  const page = `${siteUrl}/trilha-celeste`;
  const write = (subject: string, ...parts: string[]) => ({
    subject,
    text: [greet(name), ...parts, "Trilha Celeste"].join("\n\n"),
  });
  switch (kind) {
    case "password_reset":
      return write(
        "Crie outra senha",
        `Abra este link para criar outra senha: ${page}/nova-senha#codigo=${code}`,
        "Ele vale por 1 hora e só pode ser usado uma vez.",
        "Não foi você? Pode ignorar este e-mail: a sua senha continua a mesma.",
      );
    case "password_changed":
      return write(
        "Sua senha foi trocada",
        "A senha da sua conta acabou de ser trocada, e todos os navegadores foram desconectados.",
        `Não foi você? Crie outra agora: ${page}/esqueci-a-senha`,
      );
    case "email_confirmation":
      return write(
        "Confirme o seu e-mail",
        `Abra este link para confirmar que este e-mail é seu: ${page}/confirmar-email#codigo=${code}`,
        "Ele vale por 24 horas.",
        "Não criou uma conta na Trilha Celeste? Pode ignorar este e-mail.",
      );
    case "team_invite":
      return write(
        "Convite para a equipe da Trilha Celeste",
        "Você foi convidado para guiar passeios na Trilha Celeste.",
        `Abra este link para criar a sua senha: ${page}/nova-senha#convite&codigo=${code}`,
        "Ele vale por 7 dias e só pode ser usado uma vez. Ninguém da agência vê a sua senha.",
        "Não esperava este convite? Pode ignorar este e-mail.",
      );
  }
}
