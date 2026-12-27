/*
 * O TRABALHO DO GUIA (regras 14 a 16 de docs/regras.md). Regra pura.
 * O material, o relatório, a folga e a troca. Quem confere de quem é a noite é can().
 */
import type { Attendance, NightStatus } from "../generated/prisma/enums.ts";
import { addDays, agencyToday } from "./agencyDay.ts";
import { MAX_DAYS_AHEAD } from "./newNights.ts";

const HOUR = 60 * 60 * 1000;

/* O MATERIAL. O nome curto vai para o banco: mudar o texto não desmarca o que já foi conferido */

const PREP = {
  telescope: "Telescópio e oculares",
  laser: "Caneta laser verde",
  tripod: "Tripé reserva",
  batteries: "Baterias extras",
  light_painting: "Lanternas para a luz pintada",
  stool: "Banquinho para as crianças",
  blankets: "Cangas extras",
  snack: "Lanche das crianças",
  red_lights: "Lanternas de luz vermelha",
  first_aid: "Kit de primeiros socorros",
  drinks: "Chá, café e copos",
  radio: "Celular carregado e rádio",
  warm_clothes: "Agasalho extra",
};
export type PrepItem = keyof typeof PREP;
export const PREP_ITEMS = Object.keys(PREP) as [PrepItem, ...PrepItem[]];

const FOR_ALL: PrepItem[] = ["red_lights", "first_aid", "drinks", "radio", "warm_clothes"];
const BY_TOUR: Record<string, PrepItem[]> = {
  observacao: ["telescope", "laser"],
  astrofoto: ["tripod", "batteries", "light_painting"],
  familia: ["telescope", "stool", "blankets", "snack"],
};
export const prepItemsOf = (tour: string): PrepItem[] => [...(BY_TOUR[tour] ?? []), ...FOR_ALL];

export const listPrep = (tour: string, done: string[]) =>
  prepItemsOf(tour).map((item) => ({ item, label: PREP[item], done: done.includes(item) }));

/* A NOITE */

interface Night {
  status: NightStatus;
  startsAt: Date;
}

// Antes de começar, não há o que contar
export const reportOpen = ({ status, startsAt }: Night, now: Date) =>
  status === "open" && startsAt <= now;

// Depois de começar, não há mais o que trocar nem separar
export const stillAhead = ({ status, startsAt }: Night, now: Date) =>
  status === "open" && startsAt > now;

// A noite de hoje continua no início do guia até uma hora depois de acabar, mesmo após a meia-noite
export const isOnStage = (night: Night & { durationMinutes: number }, now: Date) =>
  night.status === "open" &&
  night.startsAt.getTime() + night.durationMinutes * 60 * 1000 + HOUR > now.getTime();

// O guia precisa do telefone para o passeio, não para sempre. A dona continua vendo
export const guideSeesContacts = (nightDate: string, now: Date) =>
  agencyToday(now) <= addDays(nightDate, 1);

interface DoneNight {
  report: object | null;
  bookings: { people: number; attendance: Attendance | null }[];
}

export function summarizeNights(nights: DoneNight[]) {
  const count = (wanted: Attendance) =>
    nights
      .flatMap(({ bookings }) => bookings)
      .filter(({ attendance }) => attendance === wanted)
      .reduce((sum, { people }) => sum + people, 0);
  const [came, missed] = [count("came"), count("missed")];
  return {
    nights: nights.length,
    came,
    // Quem ninguém marcou fica fora: não dá para saber se veio
    presence: came + missed > 0 ? came / (came + missed) : null,
    toReport: nights.filter(({ report }) => !report).length,
  };
}

/* A FOLGA */

export type DayOffProblem = "past" | "too_far";

export function dayOffProblem(date: string, now: Date): DayOffProblem | null {
  const today = agencyToday(now);
  if (date <= today) return "past";
  return date > addDays(today, MAX_DAYS_AHEAD) ? "too_far" : null;
}
