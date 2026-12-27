/*
 * A AGENDA NO BANCO: todas as noites de um período, inclusive as passadas e as canceladas.
 * Da reserva saem só os números: quem são as pessoas não aparece aqui.
 */
import { randomUUID } from "node:crypto";
import { HOLDS_SEAT } from "../domain/bookings.ts";
import type { SkipReason } from "../schemas/agenda.ts";
import { record } from "./audit.ts";
import { inTransaction, workspaceDb } from "./workspaces.ts";

// Um pagamento desfeito continua no banco, mas não conta
export const VALID_PAYMENT = {
  where: { undoneAt: null },
  select: {
    amountCents: true,
    method: true,
    createdAt: true,
    receiver: { select: { name: true } },
  },
};

// from e to em AAAA-MM-DD, os dois incluídos
export function findAgenda(workspaceId: string, from: string, to: string) {
  return workspaceDb(workspaceId).night.findMany({
    where: { nightDate: { gte: new Date(from), lte: new Date(to) } },
    select: {
      id: true,
      nightDate: true,
      startsAt: true,
      seats: true,
      status: true,
      guide: { select: { id: true, name: true } },
      bookings: {
        where: { status: { in: HOLDS_SEAT } },
        select: { people: true, unitPriceCents: true, attendance: true, payments: VALID_PAYMENT },
      },
      tour: {
        select: {
          slug: true,
          name: true,
          place: { select: { latitude: true, longitude: true } },
        },
      },
    },
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
  });
}
export type AgendaRow = Awaited<ReturnType<typeof findAgenda>>[number];

/* ABRIR NOITES */

// Quem pode guiar: a equipe com acesso, e a dona também
export const CAN_GUIDE = { role: { in: ["guide" as const, "owner" as const] }, active: true };

export async function findNightOptions(workspaceId: string) {
  const db = workspaceDb(workspaceId);
  const [tours, guides] = await Promise.all([
    db.tour.findMany({
      select: {
        slug: true,
        name: true,
        defaultSeats: true,
        nights: {
          select: { startsAt: true, guideId: true },
          orderBy: { startsAt: "desc" },
          take: 1,
        },
      },
      orderBy: { name: "asc" },
    }),
    db.user.findMany({
      select: { id: true, name: true },
      where: CAN_GUIDE,
      orderBy: { name: "asc" },
    }),
  ]);
  return { tours, guides };
}

export interface NewNights {
  workspaceId: string;
  actorId: string;
  tour: string;
  guideId: string;
  seats: number;
  nights: { date: string; startsAt: Date }[];
}

export type NewNightsResult =
  | { status: "tour_not_found" }
  | { status: "guide_not_found" }
  | { status: "done"; created: string[]; skipped: { date: string; reason: SkipReason }[] };

/*
 * Quem diz se há conflito é o índice único do banco, na hora de gravar. Conferir antes e gravar
 * depois deixaria passar dois pedidos juntos. Aqui, a noite em conflito é pulada e as outras entram.
 */
export function openNights(request: NewNights): Promise<NewNightsResult> {
  const { workspaceId, actorId, tour: slug, guideId, seats, nights } = request;
  return inTransaction(workspaceId, async ({ db, lockPerson }): Promise<NewNightsResult> => {
    const tour = await db.tour.findFirst({ select: { id: true, name: true }, where: { slug } });
    if (!tour) return { status: "tour_not_found" };
    await lockPerson(guideId); // retirar o acesso dela agora espera a nossa vez
    const guide = await db.user.findFirst({
      select: { name: true },
      where: { ...CAN_GUIDE, id: guideId },
    });
    if (!guide) return { status: "guide_not_found" };

    // A folga tranca a mesma pessoa: ou ela já está aqui, ou espera estas noites entrarem
    const off = await db.dayOff.findMany({
      select: { date: true },
      where: { guideId, date: { in: nights.map(({ date }) => new Date(date)) } },
    });
    const daysOff = new Set(off.map(({ date }) => date.toISOString().slice(0, 10)));
    const working = nights.filter(({ date }) => !daysOff.has(date));

    // Os ids nascem aqui para saber, depois, quais entraram
    const rows = working.map(({ date, startsAt }) => ({
      id: randomUUID(),
      nightDate: new Date(date),
      startsAt,
      seats,
      tourId: tour.id,
      guideId,
    }));
    await db.night.createMany({ data: rows, skipDuplicates: true });

    const open = await db.night.findMany({
      select: { id: true, nightDate: true, guideId: true },
      where: {
        status: "open",
        nightDate: { in: rows.map(({ nightDate }) => nightDate) },
        OR: [{ guideId }, { tourId: tour.id }],
      },
    });
    const entered = new Set(open.map(({ id }) => id));
    const busy = new Set(
      open.filter((night) => night.guideId === guideId).map((n) => n.nightDate.getTime()),
    );
    const dateOf = (row: { nightDate: Date }) => row.nightDate.toISOString().slice(0, 10);
    const created = rows.filter(({ id }) => entered.has(id)).map(dateOf);
    if (created.length > 0) {
      const details = { tour: tour.name, guide: guide.name, dates: created };
      await record(db, actorId, { kind: "nights_opened", details });
    }
    const reasons = new Map<string, SkipReason>([...daysOff].map((d) => [d, "guide_day_off"]));
    for (const row of rows.filter(({ id }) => !entered.has(id))) {
      const isBusy = busy.has(row.nightDate.getTime());
      reasons.set(dateOf(row), isBusy ? "guide_busy" : "tour_repeated");
    }
    return {
      status: "done",
      created,
      skipped: nights.flatMap(({ date }) => {
        const reason = reasons.get(date);
        return reason ? [{ date, reason }] : [];
      }),
    };
  });
}
