// A AGENDA DE MENTIRA dos testes: a visão geral vazia e uma noite que cada teste ajusta
import { http, HttpResponse } from "msw";
import type { AgendaNight, NightWork, Overview } from "../services/types";

export const EMPTY_OVERVIEW: Overview = {
  numbers: {
    nights: 0,
    seats: 0,
    takenSeats: 0,
    toReceiveCents: 0,
    weekNights: 0,
    weekPeople: 0,
  },
  waiting: 0,
  toCheck: 0,
  skyLate: false,
  swaps: [],
  issues: [],
  next: null,
  week: [],
  decisions: [],
};

export const answerOverview = (overview: Overview = EMPTY_OVERVIEW) =>
  http.get("*/v1/agenda/overview", () => HttpResponse.json(overview));

export const agendaNight = (
  id: string,
  date: string,
  changes: Partial<AgendaNight> = {},
): AgendaNight => ({
  id,
  date,
  startsAt: `${date}T23:30:00.000Z`,
  status: "open",
  seats: 10,
  takenSeats: 4,
  tour: { slug: "observacao", name: "Observação guiada no cerrado" },
  guide: { id: "caio", name: "Caio Reis" },
  sky: { status: "available", score: 8.2, level: "good" },
  ...changes,
});

// O trabalho do guia em uma noite que ainda não teve nada
export const NO_WORK: NightWork = { prep: [], reportOpen: false, report: null, swap: null };
