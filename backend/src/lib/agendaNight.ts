/*
 * UMA NOITE DA AGENDA NO BANCO: ver quem vai e mudar horário, guia e vagas.
 */
import { agencyTime } from "../domain/agencyDay.ts";
import { changesBetween } from "../domain/audit.ts";
import { HOLDS_SEAT } from "../domain/bookings.ts";
import { countPeople } from "../domain/agenda.ts";
import { startOf } from "../domain/newNights.ts";
import { Prisma } from "../generated/prisma/client.ts";
import type { NightBody } from "../schemas/agenda.ts";
import { CAN_GUIDE, VALID_PAYMENT } from "./agenda.ts";
import { record } from "./audit.ts";
import { closeSwap, isDayOff, tellGuide } from "./fieldWork.ts";
import { inTransaction, workspaceDb } from "./workspaces.ts";

export function findAgendaNight(workspaceId: string, id: string) {
  return workspaceDb(workspaceId).night.findFirst({
    where: { id },
    select: {
      id: true,
      nightDate: true,
      startsAt: true,
      seats: true,
      status: true,
      cancelReason: true,
      guide: { select: { id: true, name: true } },
      tour: {
        select: {
          slug: true,
          name: true,
          durationMinutes: true,
          place: { select: { name: true, city: true, latitude: true, longitude: true } },
        },
      },
      prep: { select: { item: true } },
      report: {
        select: {
          sky: true,
          seen: true,
          issue: true,
          updatedAt: true,
          author: { select: { name: true } },
        },
      },
      swaps: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          guideId: true,
          reason: true,
          createdAt: true,
          outcome: true,
          guide: { select: { name: true } },
        },
      },
      bookings: {
        where: { status: { in: HOLDS_SEAT } },
        select: {
          id: true,
          status: true,
          people: true,
          unitPriceCents: true,
          guideNote: true,
          attendance: true,
          payments: VALID_PAYMENT,
          travelers: { select: { name: true }, orderBy: { position: "asc" } },
          customer: {
            select: {
              id: true,
              name: true,
              phone: true,
              emergencyContactName: true,
              emergencyContactPhone: true,
            },
          },
        },
        orderBy: [{ customer: { name: "asc" } }, { id: "asc" }],
      },
    },
  });
}

export type NightChange =
  | { status: "not_found" }
  | { status: "closed" }
  | { status: "past_time" }
  | { status: "guide_not_found" }
  | { status: "guide_busy" }
  | { status: "guide_day_off" }
  | { status: "seats_taken"; taken: number }
  | { status: "done"; notified: number };

function tryToChange(
  workspaceId: string,
  actorId: string,
  id: string,
  { time, guideId, seats }: NightBody,
): Promise<NightChange> {
  return inTransaction(workspaceId, async ({ db, lockNight, lockPerson }): Promise<NightChange> => {
    // Antes de qualquer leitura (decisão 0013): uma reserva feita agora entra na conta, ou espera
    await lockNight(id);
    const night = await db.night.findFirst({
      where: { id },
      select: {
        nightDate: true,
        startsAt: true,
        seats: true,
        status: true,
        guideId: true,
        tour: { select: { name: true } },
        guide: { select: { name: true } },
        bookings: {
          where: { status: { in: HOLDS_SEAT } },
          select: { id: true, people: true, customerId: true },
        },
      },
    });
    if (!night) return { status: "not_found" };
    const now = new Date();
    if (night.status !== "open" || night.startsAt <= now) return { status: "closed" };

    const sameTime = agencyTime(night.startsAt) === time;
    const date = night.nightDate.toISOString().slice(0, 10);
    const startsAt = sameTime ? night.startsAt : startOf(date, time);
    if (startsAt <= now) return { status: "past_time" };
    const taken = countPeople(night.bookings);
    if (seats < taken) return { status: "seats_taken", taken };
    const where = { ...CAN_GUIDE, id: guideId };
    await lockPerson(guideId); // retirar o acesso dela agora espera a nossa vez
    const guide = await db.user.findFirst({ select: { name: true }, where });
    if (!guide) return { status: "guide_not_found" };
    const newGuide = guideId !== night.guideId;
    if (newGuide && (await isDayOff(db, guideId, date))) return { status: "guide_day_off" };

    await db.night.update({ where: { id }, data: { startsAt, guideId, seats } });
    const changes = changesBetween([
      { field: "time", from: agencyTime(night.startsAt), to: time },
      { field: "guide", from: night.guide.name, to: guide.name },
      { field: "seats", from: night.seats, to: seats },
    ]);
    if (changes.length > 0) {
      const details = { tour: night.tour.name, date, changes };
      await record(db, actorId, { kind: "night_changed", details });
    }
    // Escolher outra pessoa é dizer sim a quem pediu a troca. Quem não pediu também fica sabendo
    const accepted = newGuide && (await closeSwap(db, id, "accepted", now));
    if (newGuide) await tellGuide(db, "night_assigned", { nightId: id, guideId, actorId });
    if ((newGuide && !accepted) || (!newGuide && !sameTime)) {
      await tellGuide(db, "night_updated", { nightId: id, guideId: night.guideId, actorId });
    }
    if (sameTime) return { status: "done", notified: 0 };

    // Na mesma transação: não existe horário novo sem aviso. O texto é montado na hora do envio,
    // então um aviso antigo diria o mesmo: ele sai, e o novo entra com outro id. Repetir o id
    // faria o serviço de e-mail achar que já entregou (decisão 0014)
    const kind = "night_changed" as const;
    const bookingId = { in: night.bookings.map((booking) => booking.id) };
    await db.message.deleteMany({ where: { kind, bookingId } });
    await db.message.createMany({
      data: night.bookings.map(({ id, customerId }) => ({
        kind,
        userId: customerId,
        bookingId: id,
      })),
    });
    return { status: "done", notified: night.bookings.length };
  });
}

export async function changeNight(
  workspaceId: string,
  actorId: string,
  id: string,
  body: NightBody,
): Promise<NightChange> {
  try {
    return await tryToChange(workspaceId, actorId, id, body);
  } catch (err) {
    // A data e o passeio não mudam aqui: o único índice que pode recusar é o do guia
    const busy = err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
    if (busy) return { status: "guide_busy" };
    throw err;
  }
}
