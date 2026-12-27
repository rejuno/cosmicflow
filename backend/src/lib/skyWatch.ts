/*
 * O VIGIA DO CÉU, NO BANCO (decisão 0021)
 * O alerta e as mensagens dele são gravados juntos. O índice único recusa o repetido, então rodar
 * três vezes, ou duas ao mesmo tempo, envia um aviso só.
 */
import { randomUUID } from "node:crypto";
import { freeSeats, HOLDS_SEAT } from "../domain/bookings.ts";
import { countPeople } from "../domain/agenda.ts";
import { needsAlert, shouldTell } from "../domain/skyWatch.ts";
import { record } from "./audit.ts";
import { inTransaction, workspaceDb } from "./workspaces.ts";

const WAITING = { notifiedAt: null };

// Só as noites em que uma nota mudaria algo: com reservas, ou com alguém esperando o céu melhorar
export function findNightsToCheck(workspaceId: string, now: Date, lastDate: string) {
  return workspaceDb(workspaceId).night.findMany({
    where: {
      status: "open",
      startsAt: { gt: now },
      nightDate: { lte: new Date(lastDate) },
      OR: [{ bookings: { some: { status: { in: HOLDS_SEAT } } } }, { watches: { some: WAITING } }],
    },
    select: {
      id: true,
      nightDate: true,
      tour: { select: { place: { select: { latitude: true, longitude: true } } } },
    },
    orderBy: { startsAt: "asc" },
  });
}

export interface Settled {
  alerts: number;
  improved: number;
}

interface Checked {
  workspaceId: string;
  nightId: string;
  score: number;
  limit: number;
  now: Date;
}

export function settleNight({ workspaceId, nightId, score, limit, now }: Checked) {
  return inTransaction(workspaceId, async ({ db, lockNight }): Promise<Settled> => {
    await lockNight(nightId); // ninguém cancela nem reserva enquanto contamos
    const night = await db.night.findFirst({
      where: { id: nightId, status: "open", startsAt: { gt: now } },
      select: {
        seats: true,
        guideId: true,
        bookings: {
          where: { status: { in: HOLDS_SEAT } },
          select: { people: true, customerId: true },
        },
        watches: { where: WAITING, select: { id: true, userId: true } },
      },
    });
    if (!night) return { alerts: 0, improved: 0 };

    const people = countPeople(night.bookings);
    let alerts = 0;
    if (needsAlert({ people, score, limit })) {
      const id = randomUUID();
      ({ count: alerts } = await db.skyAlert.createMany({
        data: [{ id, nightId, score, people }],
        skipDuplicates: true,
      }));
      if (alerts > 0) {
        const team = await db.user.findMany({
          where: {
            active: true,
            notifyByEmail: true,
            OR: [{ role: "owner" }, { id: night.guideId }],
          },
          select: { id: true },
        });
        await db.message.createMany({
          data: team.map((person) => ({
            kind: "sky_alert" as const,
            userId: person.id,
            alertId: id,
          })),
        });
      }
    }

    const free = freeSeats(night.seats, night.bookings);
    const booked = new Set(night.bookings.map(({ customerId }) => customerId));
    const told = night.watches.filter(({ userId }) =>
      shouldTell({ score, hasBooking: booked.has(userId), freeSeats: free }),
    );
    await db.skyWatch.updateMany({
      where: { id: { in: told.map(({ id }) => id) } },
      data: { notifiedAt: now, scoreAfter: score },
    });
    await db.message.createMany({
      data: told.map(({ id, userId }) => ({
        kind: "sky_improved" as const,
        userId,
        watchId: id,
      })),
    });
    return { alerts, improved: told.length };
  });
}

/* O PEDIDO DO CLIENTE */

export const findOpenNight = (workspaceId: string, id: string, now: Date) =>
  workspaceDb(workspaceId).night.findFirst({
    where: { id, status: "open", startsAt: { gt: now } },
    select: {
      nightDate: true,
      tour: { select: { place: { select: { latitude: true, longitude: true } } } },
    },
  });

// Dois cliques deixam um pedido só: o índice único recusa o segundo
export async function addWatch(
  workspaceId: string,
  watch: { userId: string; nightId: string; scoreBefore: number },
): Promise<void> {
  await workspaceDb(workspaceId).skyWatch.createMany({ data: [watch], skipDuplicates: true });
}

// O que já virou aviso fica: a mensagem fala dele
export async function removeWatch(
  workspaceId: string,
  userId: string,
  nightId: string,
): Promise<void> {
  await workspaceDb(workspaceId).skyWatch.deleteMany({ where: { userId, nightId, ...WAITING } });
}

export const findWatches = (workspaceId: string, userId: string, now: Date) =>
  workspaceDb(workspaceId).skyWatch.findMany({
    where: { userId, ...WAITING, night: { status: "open", startsAt: { gt: now } } },
    select: {
      night: {
        select: {
          id: true,
          nightDate: true,
          startsAt: true,
          tour: {
            select: {
              slug: true,
              name: true,
              place: { select: { latitude: true, longitude: true } },
            },
          },
        },
      },
    },
    orderBy: { night: { startsAt: "asc" } },
  });

/* A TELA DA DONA */

export const findAlerts = (workspaceId: string, take: number) =>
  workspaceDb(workspaceId).skyAlert.findMany({
    select: {
      id: true,
      score: true,
      people: true,
      createdAt: true,
      night: { select: { id: true, nightDate: true, tour: { select: { name: true } } } },
      messages: { select: { user: { select: { name: true } } } },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take,
  });

export const findAlertPeople = (workspaceId: string) =>
  workspaceDb(workspaceId).user.findMany({
    where: { role: { in: ["guide", "owner"] }, active: true },
    select: { id: true, name: true, role: true, notifyByEmail: true },
    orderBy: [{ role: "desc" }, { name: "asc" }],
  });

export const findPlaces = (workspaceId: string) =>
  workspaceDb(workspaceId).tour.findMany({
    select: {
      slug: true,
      place: { select: { slug: true, name: true, latitude: true, longitude: true } },
    },
    orderBy: { name: "asc" },
  });

export function setAlertLimit(workspaceId: string, actorId: string, limit: number) {
  return inTransaction(workspaceId, async ({ db, swapAlertLimit }) => {
    const from = await swapAlertLimit(limit);
    if (from === limit) return;
    await record(db, actorId, { kind: "alert_limit_changed", details: { from, to: limit } });
  });
}

// false: a pessoa não é da equipe, ou já saiu
export function setAlertEmail(
  workspaceId: string,
  actorId: string,
  personId: string,
  on: boolean,
): Promise<boolean> {
  return inTransaction(workspaceId, async ({ db, lockPerson }) => {
    await lockPerson(personId);
    const person = await db.user.findFirst({
      where: { id: personId, role: { in: ["guide", "owner"] }, active: true },
      select: { name: true, notifyByEmail: true },
    });
    if (!person) return false;
    if (person.notifyByEmail === on) return true;
    await db.user.update({ where: { id: personId }, data: { notifyByEmail: on } });
    const details = { person: person.name, on };
    await record(db, actorId, { kind: "alert_email_changed", details });
    return true;
  });
}
