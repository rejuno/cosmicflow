/*
 * AS MENSAGENS: o texto de cada e-mail e quando tentar de novo. Regra pura.
 */
import type {
  BookingStatus,
  MessageKind,
  NightCancelReason,
  NightStatus,
} from "../generated/prisma/enums.ts";
import { NIGHT_REASONS } from "./audit.ts";
import { bookingCode, freeCancelUntil } from "./bookings.ts";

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
  user: { id: string; active: boolean; emailVerified: boolean };
  booking: { status: BookingStatus; waitsAnswer: boolean } | null;
  /** Só nas da equipe e do vigia do céu */
  night: { status: NightStatus; startsAt: Date; guideId: string } | null;
  /** Só nas da troca de guia */
  swap: { waiting: boolean } | null;
}

// Entre o pedido e o envio, algo pode ter mudado. Avisar que uma reserva cancelada
// está confirmada seria mentira
export function stillMakesSense(message: Situation, now: Date): boolean {
  const { kind, createdAt, user, booking, night, swap } = message;
  const ahead = user.active && night?.status === "open" && night.startsAt > now;
  switch (kind) {
    case "booking_confirmed":
    case "date_confirmed":
      return booking?.status === "confirmed";
    case "night_changed":
      return booking?.status === "confirmed" || booking?.status === "awaiting_customer";
    // O link já foi usado, ou o prazo acabou antes de a mensagem sair
    case "night_moved":
      return booking?.status === "awaiting_customer" && booking.waitsAnswer;
    case "night_cancelled":
      return booking?.status === "choose_date" && booking.waitsAnswer;
    case "reschedule_expired":
      return booking?.status === "choose_date" && !booking.waitsAnswer;
    case "booking_cancelled":
      return booking?.status === "cancelled";
    // A noite pode ter sido cancelada, ou já ter começado
    case "sky_alert":
    case "sky_improved":
    case "swap_accepted":
    case "swap_refused":
      return ahead;
    case "swap_requested":
      return ahead && swap?.waiting === true;
    // A dona pode ter mudado de ideia antes de o aviso sair
    case "night_assigned":
      return ahead && night?.guideId === user.id;
    // Vale também para a noite cancelada: é essa a notícia
    case "night_updated":
      return user.active && night !== null && night.startsAt > now;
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

export const BOOKING_KINDS = [
  "booking_confirmed",
  "booking_cancelled",
  "night_changed",
  "night_moved",
  "night_cancelled",
  "date_confirmed",
  "reschedule_expired",
] as const satisfies MessageKind[];
export type BookingKind = (typeof BOOKING_KINDS)[number];
export type SkyKind = "sky_alert" | "sky_improved";
export const TEAM_KINDS = [
  "swap_requested",
  "swap_accepted",
  "swap_refused",
  "night_assigned",
  "night_updated",
] as const satisfies MessageKind[];
export type TeamKind = (typeof TEAM_KINDS)[number];
export type AccountKind = Exclude<MessageKind, BookingKind | SkyKind | TeamKind>;

// As que o cliente lê no site
export const SITE_KINDS = [...BOOKING_KINDS, "sky_improved"] as const satisfies MessageKind[];

export interface BookingFacts {
  bookingId: string;
  customerName: string;
  tourName: string;
  placeName: string;
  guideName: string;
  startsAt: Date;
  people: number;
  totalCents: number;
  /** Só nas mensagens de uma remarcação */
  change?:
    | {
        from: Date;
        reason: NightCancelReason | null;
        answerBy: Date;
        /** No e-mail, o link secreto. Na tela Mensagens, a página da viagem, que pede o login */
        answerUrl: string;
      }
    | undefined;
}

const inBrasilia = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...options });
const DAY = inBrasilia({ weekday: "long", day: "numeric", month: "long" });
const TIME = inBrasilia({ hour: "2-digit", minute: "2-digit" });
const PRICE = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

const seats = (people: number) => (people === 1 ? "sua vaga" : `suas ${people} vagas`);

const when = (instant: Date) => `${DAY.format(instant)}, às ${TIME.format(instant)}`;

const greet = (name: string) => `Olá, ${name.split(" ")[0]}!`;

export function bookingEmail(
  kind: BookingKind,
  facts: BookingFacts,
  siteUrl: string,
  now: Date,
): { subject: string; text: string } {
  const { bookingId, tourName, startsAt, people } = facts;
  const code = bookingCode(bookingId);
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

  if (kind === "night_moved" || kind === "night_cancelled" || kind === "reschedule_expired") {
    return rescheduleEmail(kind, facts, hello);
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

  const isNew = kind === "booking_confirmed";
  return {
    subject: `${isNew ? "Reserva confirmada" : "Nova data confirmada"}: ${tourName}`,
    text: [
      hello,
      isNew ? "Sua noite de estrelas está reservada." : "Sua nova data está confirmada.",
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

function rescheduleEmail(
  kind: "night_moved" | "night_cancelled" | "reschedule_expired",
  { bookingId, tourName, startsAt, people, change }: BookingFacts,
  hello: string,
): { subject: string; text: string } {
  if (!change) throw new Error("mensagem de remarcação sem a remarcação");
  const { from, reason, answerBy, answerUrl } = change;
  const code = bookingCode(bookingId);
  const why = reason ? `: ${NIGHT_REASONS[reason]}` : "";
  const fell = `Cancelamos a noite de ${DAY.format(from)}${why}.`;
  const write = (subject: string, ...parts: string[]) => ({
    subject: `${subject}: ${tourName}`,
    text: [hello, ...parts, "Trilha Celeste"].join("\n\n"),
  });
  switch (kind) {
    case "night_moved":
      return write(
        "Confirme a nova data",
        fell,
        `Já guardamos ${seats(people)} em outra noite: ${when(startsAt)}. O preço é o mesmo da reserva ${code}.`,
        `Confirme, escolha outra data ou cancele sem custo: ${answerUrl}`,
        `Responda até ${when(answerBy)}. Depois disso, a vaga volta para a agenda.`,
      );
    case "night_cancelled":
      return write(
        "Escolha outra data",
        fell,
        `A reserva ${code} continua sua, com o mesmo preço. Escolha outra noite ou cancele sem custo: ${answerUrl}`,
        `Responda até ${when(answerBy)}.`,
      );
    case "reschedule_expired":
      return write(
        "O prazo para a nova data acabou",
        `Não recebemos a sua resposta sobre a reserva ${code}, e a vaga voltou para a agenda. Nada foi cobrado.`,
        "Ainda quer ir? Fale com a agência: enviamos outro link para você escolher a data.",
      );
  }
}

export interface SkyFacts {
  name: string;
  tour: { slug: string; name: string };
  date: string;
  startsAt: Date;
  score: number;
  /** Só no alerta */
  people?: number;
  /** Só no aviso ao cliente: a nota do dia em que ele pediu */
  before?: number;
  /** Só para quem pode abrir a página da noite */
  nightUrl?: string | undefined;
}
const grade = (score: number) => score.toFixed(1).replace(".", ",");
const SHORT_DAY = inBrasilia({ day: "numeric", month: "long" });

export function skyEmail(
  kind: SkyKind,
  facts: SkyFacts,
  siteUrl: string,
): { subject: string; text: string } {
  const { name, tour, date, startsAt, score, people = 0, before = 0, nightUrl } = facts;
  const night = `${tour.name}, ${when(startsAt)}`;
  if (kind === "sky_alert") {
    const group = people === 1 ? "Há 1 pessoa reservada" : `Há ${people} pessoas reservadas`;
    return {
      subject: `Céu ruim em ${SHORT_DAY.format(startsAt)}: ${tour.name}`,
      text: [
        greet(name),
        `O céu deve fechar nesta noite: ${night}. A nota do céu está em ${grade(score)}. ${group}.`,
        nightUrl
          ? `Mantenha, remarque ou cancele a noite: ${nightUrl}`
          : "A agência decide se a noite acontece. Se você acha melhor remarcar, fale com ela.",
        "Você só recebe outro aviso desta noite se a nota mudar.",
        "Trilha Celeste",
      ].join("\n\n"),
    };
  }
  const book = `${siteUrl}/trilha-celeste/passeios/${tour.slug}?noite=${date}#reservar`;
  return {
    subject: `O céu de ${SHORT_DAY.format(startsAt)} melhorou`,
    text: [
      greet(name),
      `Você pediu um aviso, e a notícia é boa: ${night}. A nota do céu subiu de ${grade(before)} para ${grade(score)}.`,
      "Já tem reserva nesta noite? Ela continua valendo, e você não precisa fazer nada.",
      `Ainda não tem? Escolha as suas vagas: ${book}`,
      "Trilha Celeste",
    ].join("\n\n"),
  };
}

export interface TeamFacts {
  name: string;
  tourName: string;
  startsAt: Date;
  nightUrl: string;
  /** Como a noite está para quem recebe, na hora do envio */
  now: "yours" | "not_yours" | "cancelled";
  /** Só no pedido para a dona */
  asker?: string | undefined;
  reason?: string | undefined;
}

export function teamEmail(
  kind: TeamKind,
  { name, tourName, startsAt, nightUrl, now, asker = "", reason = "" }: TeamFacts,
): { subject: string; text: string } {
  const night = `${tourName}, ${when(startsAt)}`;
  const day = SHORT_DAY.format(startsAt);
  const write = (subject: string, ...parts: string[]) => ({
    subject,
    text: [greet(name), ...parts, "Trilha Celeste"].join("\n\n"),
  });
  switch (kind) {
    case "swap_requested":
      return write(
        `${asker} pediu troca em ${day}`,
        `${asker} pediu para trocar de guia nesta noite: ${night}.`,
        `Motivo: ${reason}`,
        `Escolha quem vai no lugar, ou mantenha: ${nightUrl}`,
        "Enquanto você não responder, a noite continua com quem pediu.",
      );
    case "swap_accepted":
      return write(
        `Troca aceita: ${day}`,
        `A dona encontrou outra pessoa para guiar esta noite: ${night}. Ela saiu da sua agenda.`,
      );
    case "swap_refused":
      return write(
        `Sobre a troca de ${day}`,
        `Desta vez não deu para trocar. Esta noite continua com você: ${night}.`,
        `Se precisar, fale com a dona. A noite está aqui: ${nightUrl}`,
      );
    case "night_assigned":
      return write(
        `Uma noite nova para você: ${day}`,
        `Você vai guiar esta noite: ${night}.`,
        `Veja o grupo e o material: ${nightUrl}`,
      );
    // Um tipo só: o texto conta como a noite ficou, mesmo que ela tenha mudado duas vezes
    case "night_updated":
      if (now === "cancelled") {
        return write(
          `Noite cancelada: ${day}`,
          `A agência cancelou esta noite: ${night}. Os clientes já foram avisados.`,
        );
      }
      if (now === "not_yours") {
        return write(
          `Mudança na sua agenda: ${day}`,
          `Outra pessoa vai guiar esta noite: ${night}. Ela saiu da sua agenda.`,
        );
      }
      return write(
        `Mudança na sua noite: ${day}`,
        `O horário mudou. Agora é assim: ${night}.`,
        `Veja a noite: ${nightUrl}`,
      );
  }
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
