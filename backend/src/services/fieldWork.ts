/*
 * SERVIÇO DO TRABALHO DO GUIA: o início dele, as noites feitas, as folgas, o material, o relatório
 * e a troca. Não conhece o Express.
 */
import { addDays, agencyToday } from "../domain/agencyDay.ts";
import { countPeople, decisionFor } from "../domain/agenda.ts";
import {
  dayOffProblem,
  isOnStage,
  prepItemsOf,
  summarizeNights,
  type PrepItem,
} from "../domain/fieldWork.ts";
import { MAX_DAYS_AHEAD } from "../domain/newNights.ts";
import type { Attendance, PaymentMethod } from "../generated/prisma/enums.ts";
import { findNightOfBooking, markAttendance, receive } from "../lib/desk.ts";
import { HttpError } from "../lib/errors.ts";
import {
  askSwap,
  findDaysOff,
  findGuideNights,
  findNightsDone,
  markDayOff,
  refuseSwap,
  removeDayOff,
  saveReport,
  setPrepItem,
  withdrawSwap,
  type FieldResult,
} from "../lib/fieldWork.ts";
import { MAIN_WORKSPACE, readSkySettings } from "../lib/workspaces.ts";
import type { NightDetail } from "../schemas/agenda.ts";
import type { ReportBody } from "../schemas/fieldWork.ts";
import type { DaysOff, GuideHome, NightsDone } from "../schemas/guide.ts";
import { toNight, wrong } from "./agenda.ts";
import { getNightDetail, type Staff } from "./agendaNight.ts";
import { wakeCourier } from "./courier.ts";
import { checkDesk } from "./desk.ts";
import { renewSampleNights } from "./sampleNights.ts";

const isoDay = (date: Date) => date.toISOString().slice(0, 10);

/* AS TELAS DELE */

export async function getGuideHome({ workspaceId, actor }: Staff): Promise<GuideHome> {
  if (workspaceId === MAIN_WORKSPACE) await renewSampleNights();
  const now = new Date();
  const [rows, done, { limit }] = await Promise.all([
    // Desde ontem: um passeio que passa da meia-noite ainda está acontecendo
    findGuideNights(workspaceId, actor.id, addDays(agencyToday(now), -1)),
    findNightsDone(workspaceId, actor.id, now),
    readSkySettings(workspaceId),
  ]);
  const onStage = rows.filter(({ tour, ...night }) =>
    isOnStage({ ...night, durationMinutes: tour.durationMinutes }, now),
  );
  const nights = await Promise.all(
    onStage.map(async ({ prep, swaps, tour, ...row }) => {
      const { durationMinutes, ...tourInfo } = tour;
      const night = await toNight({ ...row, tour: tourInfo }, now);
      const items = prepItemsOf(tour.slug);
      return {
        ...night,
        durationMinutes,
        prep: {
          done: prep.filter(({ item }) => items.includes(item as PrepItem)).length,
          total: items.length,
        },
        swapWaiting: swaps.length > 0,
        skyAlert: decisionFor(night, now, limit) === "closed_sky",
      };
    }),
  );
  const current = new Set(nights.map(({ id }) => id));
  return {
    nights,
    // A que ainda está acontecendo não está atrasada
    toReport: done
      .filter(({ id, report }) => !report && !current.has(id))
      .map(({ id, nightDate, tour }) => ({ id, date: isoDay(nightDate), tour: tour.name })),
  };
}

export async function getNightsDone({ workspaceId, actor }: Staff): Promise<NightsDone> {
  const rows = await findNightsDone(workspaceId, actor.id, new Date());
  return {
    numbers: summarizeNights(rows),
    data: rows.map(({ id, nightDate, startsAt, tour, report, bookings }) => ({
      id,
      date: isoDay(nightDate),
      startsAt: startsAt.toISOString(),
      tour,
      people: countPeople(bookings),
      came: countPeople(bookings.filter(({ attendance }) => attendance === "came")),
      sky: report?.sky ?? null,
    })),
  };
}

/* AS FOLGAS */

export const getDaysOff = async ({ workspaceId, actor }: Staff): Promise<DaysOff> => ({
  data: await findDaysOff(workspaceId, actor.id, agencyToday(new Date())),
});

const DATE_PROBLEMS = {
  past: "Escolha um dia a partir de amanhã",
  too_far: `A folga pode ser até ${MAX_DAYS_AHEAD} dias à frente`,
};

// Marcar o mesmo dia duas vezes não muda nada
export async function addDayOff(staff: Staff, date: string): Promise<DaysOff> {
  const problem = dayOffProblem(date, new Date());
  if (problem) throw wrong("date", DATE_PROBLEMS[problem]);
  const result = await markDayOff(staff.workspaceId, staff.actor.id, date);
  if (result.status === "busy") {
    throw new HttpError(409, `Você guia ${result.tour} neste dia. Abra a noite e peça a troca.`);
  }
  return getDaysOff(staff);
}

export async function dropDayOff(staff: Staff, date: string): Promise<DaysOff> {
  await removeDayOff(staff.workspaceId, staff.actor.id, date);
  return getDaysOff(staff);
}

/* A CHEGADA. A resposta é a noite dele: a ficha do balcão tem o e-mail do cliente, e o guia não
   precisa desse dado para trabalhar */

export async function receiveInField(staff: Staff, id: string, method: PaymentMethod) {
  checkDesk(await receive({ ...staff, id }, method));
  return nightOfBooking(staff, id);
}

export async function markInField(staff: Staff, id: string, attendance: Attendance) {
  checkDesk(await markAttendance({ ...staff, id }, attendance));
  return nightOfBooking(staff, id);
}

async function nightOfBooking(staff: Staff, id: string): Promise<NightDetail> {
  const nightId = await findNightOfBooking(staff.workspaceId, id);
  if (!nightId) throw new HttpError(404, "Reserva não encontrada");
  return getNightDetail(staff, nightId);
}

/* DENTRO DA NOITE. A resposta é sempre a noite, como ficou */

function check(result: FieldResult, closed: string): void {
  switch (result) {
    case "done":
      return;
    case "not_found":
      throw new HttpError(404, "Noite não encontrada");
    case "not_yours":
      throw new HttpError(403, "Esta noite não é sua");
    case "closed":
      throw new HttpError(409, closed);
    case "repeated":
      throw new HttpError(409, "Você já pediu a troca desta noite. Falta a dona responder.");
    case "no_swap":
      throw new HttpError(409, "Não há um pedido de troca esperando nesta noite");
  }
}

export async function markPrep(
  staff: Staff,
  id: string,
  { item, done }: { item: PrepItem; done: boolean },
): Promise<NightDetail> {
  const result = await setPrepItem({ ...staff, id }, item, done);
  check(result, "O material se confere antes do passeio");
  return getNightDetail(staff, id);
}

export async function sendReport(staff: Staff, id: string, body: ReportBody) {
  check(await saveReport({ ...staff, id }, body), "O relatório abre quando o passeio começar");
  return getNightDetail(staff, id);
}

export async function requestSwap(staff: Staff, id: string, reason: string) {
  const result = await askSwap({ ...staff, id }, reason);
  check(result, "Só dá para pedir troca de uma noite que ainda vai acontecer");
  wakeCourier();
  return getNightDetail(staff, id);
}

export async function cancelSwap(staff: Staff, id: string) {
  check(await withdrawSwap({ ...staff, id }), "Esta noite já passou");
  return getNightDetail(staff, id);
}

export async function keepGuide(staff: Staff, id: string) {
  check(await refuseSwap({ ...staff, id }), "Esta noite já passou");
  wakeCourier();
  return getNightDetail(staff, id);
}
