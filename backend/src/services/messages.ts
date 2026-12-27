/*
 * O TEXTO DAS MENSAGENS: o que o carteiro envia e o que a pessoa lê no site.
 */
import { accountEmail, bookingEmail, type BookingKind } from "../domain/messages.ts";
import type { MessageKind } from "../generated/prisma/enums.ts";
import { getAuth } from "../lib/auth.ts";
import { findMessages, type MessageRow } from "../lib/messages.ts";
import type { Message } from "../schemas/messages.ts";

const siteUrl = () => process.env.ALLOWED_ORIGINS?.split(",")[0]?.trim() || "http://localhost:5173";

type Booked = NonNullable<MessageRow["booking"]>;

function writeBooking(kind: BookingKind, name: string, booking: Booked, now: Date) {
  const { night, people, unitPriceCents } = booking;
  const facts = {
    bookingId: booking.id,
    customerName: name,
    tourName: night.tour.name,
    placeName: night.tour.place.name,
    guideName: night.guide.name,
    startsAt: night.startsAt,
    people,
    totalCents: people * unitPriceCents,
  };
  return bookingEmail(kind, facts, siteUrl(), now);
}

const isAboutBooking = (kind: MessageKind): kind is BookingKind =>
  kind === "booking_confirmed" || kind === "booking_cancelled" || kind === "night_changed";

// Só o carteiro usa. Se a mensagem leva um link secreto, ele é criado aqui, a cada envio
export async function writeEmail({ kind, user, booking }: MessageRow, now: Date) {
  if (isAboutBooking(kind)) {
    if (!booking) throw new Error("mensagem de reserva sem reserva");
    return writeBooking(kind, user.name, booking, now);
  }
  if (kind === "password_changed") return accountEmail(kind, user.name, siteUrl());
  const { code } = await getAuth().api.createLinkCode({ body: { userId: user.id, kind } });
  return accountEmail(kind, user.name, siteUrl(), code);
}

export async function listMessages(workspaceId: string, userId: string): Promise<Message[]> {
  const rows = await findMessages(workspaceId, userId);
  return rows.flatMap((row) => {
    const { id, kind, status, user, booking } = row;
    if (!booking || !isAboutBooking(kind)) return [];
    if (status === "skipped") return []; // nunca foi para ninguém
    const date = row.finishedAt ?? row.createdAt;
    return {
      id,
      kind,
      status,
      date: date.toISOString(),
      ...writeBooking(kind, user.name, booking, date),
    };
  });
}
