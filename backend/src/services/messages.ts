/*
 * AS MENSAGENS DE UMA PESSOA: o mesmo texto que o carteiro envia, para ler no site.
 */
import { bookingEmail } from "../domain/messages.ts";
import { findMessages, type MessageRow } from "../lib/messages.ts";
import type { Message } from "../schemas/messages.ts";

const siteUrl = () => process.env.ALLOWED_ORIGINS?.split(",")[0]?.trim() || "http://localhost:5173";

export function writeMessage({ kind, user, booking }: MessageRow, now: Date) {
  const { night, people, unitPriceCents } = booking;
  const facts = {
    bookingId: booking.id,
    customerName: user.name,
    tourName: night.tour.name,
    placeName: night.tour.place.name,
    guideName: night.guide.name,
    startsAt: night.startsAt,
    people,
    totalCents: people * unitPriceCents,
  };
  return bookingEmail(kind, facts, siteUrl(), now);
}

export async function listMessages(workspaceId: string, userId: string): Promise<Message[]> {
  const rows = await findMessages(workspaceId, userId);
  return rows.flatMap((row) => {
    const { id, kind, status } = row;
    if (status === "skipped") return []; // nunca foi para ninguém
    const date = row.finishedAt ?? row.createdAt;
    return { id, kind, status, date: date.toISOString(), ...writeMessage(row, date) };
  });
}
