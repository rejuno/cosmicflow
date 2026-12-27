/*
 * O TRABALHO DO GUIA NO BANCO: as noites dele, o material, o relatório, as folgas e as trocas.
 * O que muda uma noite a tranca antes de ler (decisão 0013). A folga tranca a pessoa: abrir uma
 * noite para ela, no mesmo instante, espera a vez e vê a folga.
 */
import { randomUUID } from "node:crypto";
import { HOLDS_SEAT } from "../domain/bookings.ts";
import { reportOpen, stillAhead, type PrepItem } from "../domain/fieldWork.ts";
import { can, type Action } from "../domain/permissions.ts";
import type { SwapOutcome } from "../generated/prisma/enums.ts";
import type { Me } from "../schemas/account.ts";
import type { ReportBody } from "../schemas/fieldWork.ts";
import { record } from "./audit.ts";
import {
  inTransaction,
  workspaceDb,
  type WorkspaceDb,
  type WorkspaceTransaction,
} from "./workspaces.ts";

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/* AS NOITES DELE */

export const findGuideNights = (workspaceId: string, guideId: string, from: string) =>
  workspaceDb(workspaceId).night.findMany({
    where: { guideId, status: "open", nightDate: { gte: new Date(from) } },
    select: {
      id: true,
      nightDate: true,
      startsAt: true,
      seats: true,
      status: true,
      guide: { select: { id: true, name: true } },
      bookings: {
        where: { status: { in: HOLDS_SEAT } },
        select: { people: true, unitPriceCents: true },
      },
      prep: { select: { item: true } },
      swaps: { where: { closedAt: null }, select: { id: true } },
      tour: {
        select: {
          slug: true,
          name: true,
          durationMinutes: true,
          place: { select: { latitude: true, longitude: true } },
        },
      },
    },
    orderBy: { startsAt: "asc" },
  });

// Uma noite sem ninguém não aconteceu: não entra no histórico nem pede relatório
export const findNightsDone = (workspaceId: string, guideId: string, now: Date) =>
  workspaceDb(workspaceId).night.findMany({
    where: {
      guideId,
      status: "open",
      startsAt: { lte: now },
      bookings: { some: { status: "confirmed" } },
    },
    select: {
      id: true,
      nightDate: true,
      startsAt: true,
      tour: { select: { slug: true, name: true } },
      report: { select: { sky: true } },
      bookings: { where: { status: "confirmed" }, select: { people: true, attendance: true } },
    },
    orderBy: { startsAt: "desc" },
  });

/* MUDAR A NOITE */

export type FieldResult = "done" | "not_found" | "not_yours" | "closed" | "repeated" | "no_swap";

interface FieldAction {
  workspaceId: string;
  actor: Me;
  id: string;
}

const LOCKED = {
  status: true,
  startsAt: true,
  nightDate: true,
  guideId: true,
  guide: { select: { name: true } },
  tour: { select: { name: true } },
  report: { select: { id: true } },
  swaps: { where: { closedAt: null }, select: { id: true, guideId: true } },
} as const;

const readNight = (db: WorkspaceDb, id: string) =>
  db.night.findFirst({ where: { id }, select: LOCKED });
type LockedNight = NonNullable<Awaited<ReturnType<typeof readNight>>>;

const factsOf = (night: LockedNight) => ({ tour: night.tour.name, date: isoDay(night.nightDate) });

function onNight(
  { workspaceId, actor, id }: FieldAction,
  action: Action,
  run: (tx: WorkspaceTransaction, night: LockedNight) => Promise<FieldResult>,
): Promise<FieldResult> {
  return inTransaction(workspaceId, async (tx) => {
    await tx.lockNight(id);
    const night = await readNight(tx.db, id);
    if (!night) return "not_found";
    if (!can(actor, action, night)) return "not_yours";
    return run(tx, night);
  });
}

// Marcar duas vezes deixa uma linha só
export function setPrepItem(
  request: FieldAction,
  item: PrepItem,
  done: boolean,
  now = new Date(),
): Promise<FieldResult> {
  return onNight(request, "nights:field", async ({ db }, night) => {
    if (!stillAhead(night, now)) return "closed";
    const row = { nightId: request.id, item };
    if (done) await db.prepItem.createMany({ data: [row], skipDuplicates: true });
    else await db.prepItem.deleteMany({ where: row });
    return "done";
  });
}

export function saveReport(
  request: FieldAction,
  { sky, seen, issue }: ReportBody,
  now = new Date(),
): Promise<FieldResult> {
  const { actor, id } = request;
  return onNight(request, "nights:field", async ({ db }, night) => {
    if (!reportOpen(night, now)) return "closed";
    const data = { sky, seen, issue: issue ?? null, authorId: actor.id };
    if (night.report) await db.nightReport.update({ where: { id: night.report.id }, data });
    else await db.nightReport.create({ data: { ...data, nightId: id } });
    const details = { ...factsOf(night), again: night.report !== null };
    await record(db, actor.id, { kind: "report_sent", details });
    return "done";
  });
}

/* A TROCA */

// Ninguém é avisado do que fez. Um aviso igual que ainda não saiu dá lugar ao novo
export async function tellGuide(
  db: WorkspaceDb,
  kind: "night_assigned" | "night_updated",
  { nightId, guideId, actorId }: { nightId: string; guideId: string; actorId: string },
): Promise<void> {
  if (guideId === actorId) return;
  await db.message.deleteMany({ where: { kind, nightId, userId: guideId, status: "pending" } });
  await db.message.create({ data: { kind, nightId, userId: guideId } });
}

// Diz se havia um pedido. Quem fecha o pedido é a mesma transação da mudança: aceitar é a dona escolher outro guia.
// A resposta fica na caixa de saída de quem pediu
export async function closeSwap(
  db: WorkspaceDb,
  nightId: string,
  outcome: SwapOutcome,
  now: Date,
): Promise<boolean> {
  const swap = await db.swapRequest.findFirst({
    where: { nightId, closedAt: null },
    select: { id: true, guideId: true },
  });
  if (!swap) return false;
  await db.swapRequest.update({ where: { id: swap.id }, data: { closedAt: now, outcome } });
  if (outcome === "accepted" || outcome === "refused") {
    const kind = outcome === "accepted" ? ("swap_accepted" as const) : ("swap_refused" as const);
    await db.message.create({ data: { kind, userId: swap.guideId, swapId: swap.id } });
  }
  return true;
}

// Até a dona responder, nada muda na agenda
export function askSwap(
  request: FieldAction,
  reason: string,
  now = new Date(),
): Promise<FieldResult> {
  const { actor, id } = request;
  return onNight(request, "swaps:ask", async ({ db }, night) => {
    if (!stillAhead(night, now)) return "closed";
    if (night.swaps.length > 0) return "repeated";
    const swapId = randomUUID();
    await db.swapRequest.create({ data: { id: swapId, nightId: id, guideId: actor.id, reason } });
    const owners = await db.user.findMany({
      where: { role: "owner", active: true },
      select: { id: true },
    });
    await db.message.createMany({
      data: owners.map((owner) => ({
        kind: "swap_requested" as const,
        userId: owner.id,
        swapId,
      })),
    });
    await record(db, actor.id, { kind: "swap_requested", details: factsOf(night) });
    return "done";
  });
}

export function withdrawSwap(request: FieldAction, now = new Date()): Promise<FieldResult> {
  return onNight(request, "swaps:ask", async ({ db }, night) => {
    if (night.swaps.length === 0) return "no_swap";
    await closeSwap(db, request.id, "withdrawn", now);
    await record(db, request.actor.id, { kind: "swap_withdrawn", details: factsOf(night) });
    return "done";
  });
}

export function refuseSwap(request: FieldAction, now = new Date()): Promise<FieldResult> {
  return onNight(request, "swaps:answer", async ({ db }, night) => {
    if (night.swaps.length === 0) return "no_swap";
    await closeSwap(db, request.id, "refused", now);
    const details = { ...factsOf(night), guide: night.guide.name };
    await record(db, request.actor.id, { kind: "swap_refused", details });
    return "done";
  });
}

/* AS FOLGAS */

export const isDayOff = async (db: WorkspaceDb, guideId: string, date: string) =>
  (await db.dayOff.count({ where: { guideId, date: new Date(date) } })) > 0;

export async function findDaysOff(
  workspaceId: string,
  guideId: string,
  from: string,
): Promise<string[]> {
  const rows = await workspaceDb(workspaceId).dayOff.findMany({
    where: { guideId, date: { gte: new Date(from) } },
    select: { date: true },
    orderBy: { date: "asc" },
  });
  return rows.map(({ date }) => isoDay(date));
}

export type DayOffResult = { status: "done" } | { status: "busy"; tour: string };

export function markDayOff(
  workspaceId: string,
  guideId: string,
  date: string,
): Promise<DayOffResult> {
  return inTransaction(workspaceId, async ({ db, lockPerson }): Promise<DayOffResult> => {
    await lockPerson(guideId);
    const night = await db.night.findFirst({
      where: { guideId, status: "open", nightDate: new Date(date) },
      select: { tour: { select: { name: true } } },
    });
    if (night) return { status: "busy", tour: night.tour.name };
    const { count } = await db.dayOff.createMany({
      data: [{ guideId, date: new Date(date) }],
      skipDuplicates: true,
    });
    if (count > 0) await record(db, guideId, { kind: "day_off_marked", details: { date } });
    return { status: "done" };
  });
}

export function removeDayOff(workspaceId: string, guideId: string, date: string): Promise<void> {
  return inTransaction(workspaceId, async ({ db }) => {
    const { count } = await db.dayOff.deleteMany({ where: { guideId, date: new Date(date) } });
    if (count > 0) await record(db, guideId, { kind: "day_off_removed", details: { date } });
  });
}

/* PARA A DONA */

const NIGHT = { select: { id: true, nightDate: true, tour: { select: { name: true } } } } as const;

export const findOpenSwaps = (workspaceId: string, now: Date) =>
  workspaceDb(workspaceId).swapRequest.findMany({
    where: { closedAt: null, night: { status: "open", startsAt: { gt: now } } },
    select: { guide: { select: { name: true } }, night: NIGHT },
    orderBy: { night: { startsAt: "asc" } },
  });

// O que os guias contaram dos últimos dias e pede atenção
export const findIssues = (workspaceId: string, from: string) =>
  workspaceDb(workspaceId).nightReport.findMany({
    where: { issue: { not: null }, night: { nightDate: { gte: new Date(from) } } },
    select: { issue: true, author: { select: { name: true } }, night: NIGHT },
    orderBy: { night: { startsAt: "desc" } },
  });
