/*
 * O TEXTO DAS MENSAGENS: o que o carteiro envia e o que a pessoa lê no site.
 */
import {
  accountEmail,
  BOOKING_KINDS,
  bookingEmail,
  skyEmail,
  TEAM_KINDS,
  teamEmail,
  type TeamKind,
  type BookingKind,
} from "../domain/messages.ts";
import { answerBy } from "../domain/reschedule.ts";
import type { MessageKind } from "../generated/prisma/enums.ts";
import { getAuth } from "../lib/auth.ts";
import { linkCode } from "../lib/linkCode.ts";
import { findMessages, type MessageRow } from "../lib/messages.ts";
import type { Message } from "../schemas/messages.ts";

const siteUrl = () => process.env.ALLOWED_ORIGINS?.split(",")[0]?.trim() || "http://localhost:5173";

type Booked = NonNullable<MessageRow["booking"]>;

// A reserva pode ter mudado de noite depois desta mensagem. Ela fala da noite que valia no dia dela:
// a que caiu na primeira remarcação que veio depois. Se não houve, a de agora
const nightAt = ({ night, links }: Booked, writtenAt: Date) =>
  links.find(({ createdAt }) => createdAt > writtenAt)?.fromNight ?? night;

// O pedido de resposta de que esta mensagem fala: o mais novo do mesmo tipo
const linkOf = (kind: BookingKind, { links }: Booked) =>
  links.findLast(({ toNight, outcome }) => {
    if (kind === "night_moved") return toNight !== null;
    if (kind === "night_cancelled") return toNight === null;
    return kind === "reschedule_expired" && outcome === "expired";
  });

interface Writing {
  kind: BookingKind;
  name: string;
  booking: Booked;
  writtenAt: Date;
  now: Date;
  secret: boolean; // só o carteiro: põe no texto o link que responde sem login
}

function writeBooking({ kind, name, booking, writtenAt, now, secret }: Writing) {
  const { people, unitPriceCents } = booking;
  const link = linkOf(kind, booking);
  const night = link?.toNight ?? nightAt(booking, writtenAt);
  const page = `${siteUrl()}/trilha-celeste`;
  const change = link && {
    from: link.fromNight.startsAt,
    reason: link.fromNight.cancelReason,
    answerBy: answerBy(link),
    answerUrl: secret
      ? `${page}/remarcar#codigo=${linkCode(link.id)}`
      : `${page}/conta/viagem?reserva=${booking.id}`,
  };
  const facts = {
    bookingId: booking.id,
    customerName: name,
    tourName: night.tour.name,
    placeName: night.tour.place.name,
    guideName: night.guide.name,
    startsAt: night.startsAt,
    people,
    totalCents: people * unitPriceCents,
    change,
  };
  return bookingEmail(kind, facts, siteUrl(), now);
}

const isAboutBooking = (kind: MessageKind): kind is BookingKind =>
  (BOOKING_KINDS as readonly MessageKind[]).includes(kind);

const isAboutTeam = (kind: MessageKind): kind is TeamKind =>
  (TEAM_KINDS as readonly MessageKind[]).includes(kind);

const nightPage = (id: string) => `${siteUrl()}/trilha-celeste/conta/noite?noite=${id}`;

// O alerta da equipe e o aviso do cliente. null: a mensagem não é do vigia do céu
function writeSky({ user, alert, watch }: MessageRow) {
  const night = (alert ?? watch)?.night;
  if (!night) return null;
  const facts = {
    name: user.name,
    tour: night.tour,
    date: night.nightDate.toISOString().slice(0, 10),
    startsAt: night.startsAt,
  };
  if (alert) {
    const nightUrl = nightPage(night.id);
    const { people, score } = alert;
    return skyEmail("sky_alert", { ...facts, people, nightUrl, score: Number(score) }, siteUrl());
  }
  const [before, score] = [Number(watch?.scoreBefore), Number(watch?.scoreAfter)];
  return skyEmail("sky_improved", { ...facts, before, score }, siteUrl());
}

// Só o carteiro usa. Se a mensagem leva um link secreto, ele é criado aqui, a cada envio
export async function writeEmail(message: MessageRow, now: Date) {
  const { kind, user, booking, createdAt } = message;
  if (kind === "sky_alert" || kind === "sky_improved") {
    const email = writeSky(message);
    if (!email) throw new Error("mensagem do céu sem a noite");
    return email;
  }
  if (isAboutBooking(kind)) {
    if (!booking) throw new Error("mensagem de reserva sem reserva");
    return writeBooking({
      kind,
      name: user.name,
      booking,
      writtenAt: createdAt,
      now,
      secret: true,
    });
  }
  if (isAboutTeam(kind)) {
    const { swap } = message;
    const night = message.night ?? swap?.night;
    if (!night) throw new Error("mensagem da equipe sem a noite");
    return teamEmail(kind, {
      name: user.name,
      tourName: night.tour.name,
      startsAt: night.startsAt,
      nightUrl: nightPage(night.id),
      now:
        night.status !== "open" ? "cancelled" : night.guideId === user.id ? "yours" : "not_yours",
      asker: swap?.guide.name,
      reason: swap?.reason,
    });
  }
  if (kind === "password_changed") return accountEmail(kind, user.name, siteUrl());
  const { code } = await getAuth().api.createLinkCode({ body: { userId: user.id, kind } });
  return accountEmail(kind, user.name, siteUrl(), code);
}

export async function listMessages(workspaceId: string, userId: string): Promise<Message[]> {
  const rows = await findMessages(workspaceId, userId);
  return rows.flatMap((row) => {
    const { id, kind, status, user, booking } = row;
    if (status === "skipped") return []; // nunca foi para ninguém
    const date = row.finishedAt ?? row.createdAt;
    const sky = kind === "sky_improved" ? writeSky(row) : null;
    if (sky) return { id, kind: "sky_improved" as const, status, date: date.toISOString(), ...sky };
    if (!booking || !isAboutBooking(kind)) return [];
    return {
      id,
      kind,
      status,
      date: date.toISOString(),
      ...writeBooking({
        kind,
        name: user.name,
        booking,
        writtenAt: row.createdAt,
        now: date,
        secret: false,
      }),
    };
  });
}
