/*
 * SERVIÇO DA AGENDA: o mês da dona e a visão geral. Não conhece o Express.
 */
import { agencyTime, agencyToday, addDays, monthRange } from "../domain/agencyDay.ts";
import { countPeople, DAYS_AHEAD, listDecisions, toReceive } from "../domain/agenda.ts";
import { MAX_DAYS_AHEAD, planWeeks } from "../domain/newNights.ts";
import { countToCheck, countWaiting } from "../lib/desk.ts";
import { findAgenda, findNightOptions, openNights, type AgendaRow } from "../lib/agenda.ts";
import { findIssues, findOpenSwaps } from "../lib/fieldWork.ts";
import { HttpError } from "../lib/errors.ts";
import { isLate } from "../domain/skyWatch.ts";
import { MAIN_WORKSPACE, readSkySettings } from "../lib/workspaces.ts";
import type {
  AgendaNight,
  NightOptions,
  NightsBody,
  NightsResult,
  Overview,
  SkipReason,
} from "../schemas/agenda.ts";
import { getNightSky } from "./nightSky.ts";
import { renewSampleNights } from "./sampleNights.ts";

type NightRow = Omit<AgendaRow, "bookings"> & { bookings: { people: number }[] };

export async function toNight(row: NightRow, now: Date): Promise<AgendaNight> {
  const { nightDate, startsAt, bookings, tour, ...night } = row;
  const { place, ...tourInfo } = tour;
  const date = nightDate.toISOString().slice(0, 10);
  const ahead = night.status === "open" && startsAt > now;
  return {
    ...night,
    date,
    startsAt: startsAt.toISOString(),
    takenSeats: countPeople(bookings),
    tour: tourInfo,
    sky: ahead ? await getNightSky(Number(place.latitude), Number(place.longitude), date) : null,
  };
}

async function readNights(workspaceId: string, from: string, to: string) {
  if (workspaceId === MAIN_WORKSPACE) await renewSampleNights();
  return findAgenda(workspaceId, from, to);
}

export async function getAgendaMonth(workspaceId: string, month: string): Promise<AgendaNight[]> {
  const { from, to } = monthRange(month);
  const now = new Date();
  const rows = await readNights(workspaceId, from, to);
  return Promise.all(rows.map((row) => toNight(row, now)));
}

const labelOf = (night: { id: string; nightDate: Date; tour: { name: string } }) => ({
  id: night.id,
  date: night.nightDate.toISOString().slice(0, 10),
  tour: night.tour.name,
});

export async function getOverview(workspaceId: string): Promise<Overview> {
  const now = new Date();
  const today = agencyToday(now);
  const [all, toCheck, waiting, sky, swaps, reports] = await Promise.all([
    readNights(workspaceId, today, addDays(today, DAYS_AHEAD)),
    countToCheck(workspaceId, now),
    countWaiting(workspaceId),
    readSkySettings(workspaceId),
    findOpenSwaps(workspaceId, now),
    findIssues(workspaceId, addDays(today, -7)),
  ]);
  const rows = all.filter(({ status, startsAt }) => status === "open" && startsAt > now);
  const nights = await Promise.all(rows.map((row) => toNight(row, now)));
  const week = nights.filter(({ date }) => date < addDays(today, 7));
  const sum = (list: AgendaNight[], key: "seats" | "takenSeats") =>
    list.reduce((total, night) => total + night[key], 0);

  return {
    numbers: {
      nights: nights.length,
      seats: sum(nights, "seats"),
      takenSeats: sum(nights, "takenSeats"),
      toReceiveCents: toReceive(rows.flatMap(({ bookings }) => bookings)),
      weekNights: week.length,
      weekPeople: sum(week, "takenSeats"),
    },
    toCheck,
    waiting,
    skyLate: workspaceId === MAIN_WORKSPACE && isLate(sky.checkedAt, now),
    swaps: swaps.map(({ guide, night }) => ({ guide: guide.name, night: labelOf(night) })),
    issues: reports.flatMap(({ issue, author, night }) =>
      issue ? [{ guide: author.name, text: issue, night: labelOf(night) }] : [],
    ),
    next: nights.find(({ takenSeats }) => takenSeats > 0) ?? null,
    week,
    decisions: listDecisions(nights, now, sky.limit),
  };
}

export async function getNightOptions(workspaceId: string): Promise<NightOptions> {
  const { tours, guides } = await findNightOptions(workspaceId);
  return {
    guides,
    tours: tours.map(({ nights: [last], ...tour }) => ({
      ...tour,
      time: last ? agencyTime(last.startsAt) : null,
      guideId: guides.find(({ id }) => id === last?.guideId)?.id ?? null,
    })),
  };
}

const DATE_PROBLEMS = {
  past: "A noite precisa ser no futuro",
  too_far: `A última noite pode ser até ${MAX_DAYS_AHEAD} dias à frente`,
};
export const wrong = (field: string, message: string) =>
  new HttpError(400, "Confira os campos", { [field]: message });

const SKIPPED: Record<SkipReason, string> = {
  guide_busy: "Quem guia já tem um passeio",
  guide_day_off: "Quem guia marcou folga",
  tour_repeated: "Este passeio já tem uma saída",
};

// Abre o que dá e diz o que pulou. Só é erro quando nenhuma noite entrou
export async function openWeeks(
  workspaceId: string,
  actorId: string,
  body: NightsBody,
): Promise<NightsResult> {
  const { tour, guideId, seats } = body;
  const { nights, problem } = planWeeks({ ...body, now: new Date() });
  if (problem) throw wrong("date", DATE_PROBLEMS[problem]);

  const result = await openNights({ workspaceId, actorId, tour, guideId, seats, nights });
  if (result.status === "tour_not_found") throw wrong("tour", "Escolha o passeio");
  if (result.status === "guide_not_found") throw wrong("guideId", "Escolha quem vai guiar");

  const { created, skipped } = result;
  if (created.length > 0) return { created, skipped };
  const reason = SKIPPED[skipped[0]?.reason ?? "tour_repeated"];
  throw new HttpError(409, `${reason} ${nights.length > 1 ? "nestas datas" : "nesta noite"}`);
}
