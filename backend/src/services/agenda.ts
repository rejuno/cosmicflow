/*
 * SERVIÇO DA AGENDA: o mês da dona e a visão geral. Não conhece o Express.
 */
import { agencyToday, addDays, monthRange } from "../domain/agencyDay.ts";
import { countPeople, DAYS_AHEAD, listDecisions, toReceive } from "../domain/agenda.ts";
import { findAgenda, type AgendaRow } from "../lib/agenda.ts";
import { MAIN_WORKSPACE } from "../lib/workspaces.ts";
import type { AgendaNight, Overview } from "../schemas/agenda.ts";
import { getNightSky } from "./nightSky.ts";
import { renewSampleNights } from "./sampleNights.ts";

async function toNight(row: AgendaRow, now: Date): Promise<AgendaNight> {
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

export async function getOverview(workspaceId: string): Promise<Overview> {
  const now = new Date();
  const today = agencyToday(now);
  const rows = (await readNights(workspaceId, today, addDays(today, DAYS_AHEAD))).filter(
    ({ status, startsAt }) => status === "open" && startsAt > now,
  );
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
    next: nights.find(({ takenSeats }) => takenSeats > 0) ?? null,
    week,
    decisions: listDecisions(nights, now),
  };
}
