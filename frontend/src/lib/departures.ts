/*
 * BUSCA NA LISTA DE SAÍDAS: regra pura, sem tela e sem relógio (o dia de hoje chega por parâmetro).
 */
import type { Night } from "../services/types";
import { addDays } from "./format";

export type When = "any" | "week" | "weekend";
export type Search = { when: When; people: number; tour: string };

export const MAX_PEOPLE = 8;
export const EVERYTHING: Search = { when: "any", people: 1, tour: "all" };

// O que está na tela: a busca, a ordem e quantas saídas aparecem
export const BATCH = 6;
export type View = { search: Search; order: "date" | "sky"; shown: number };
export const firstView = (search: Search): View => ({ search, order: "date", shown: BATCH });

const isWeekend = (date: string) => [0, 5, 6].includes(new Date(`${date}T12:00:00Z`).getUTCDay()); // sexta, sábado e domingo

export function findNights(nights: Night[], { when, people, tour }: Search, today: string) {
  const weekEnd = addDays(today, 7);
  return nights.filter(
    (night) =>
      night.freeSeats >= people &&
      (tour === "all" || night.tour.slug === tour) &&
      (when !== "week" || night.date <= weekEnd) &&
      (when !== "weekend" || isWeekend(night.date)),
  );
}

const scoreOf = ({ sky }: Night) => (sky.status === "available" ? sky.score : -1);

// Da maior nota para a menor. Quem ainda não tem previsão vai para o fim, por data
export const sortBySky = (nights: Night[]) =>
  [...nights].sort((a, b) => scoreOf(b) - scoreOf(a) || a.startsAt.localeCompare(b.startsAt));

// Na página do passeio, já vem marcada a noite de melhor nota em que o grupo cabe
export const suggestNight = (nights: Night[], people: number): Night | undefined =>
  sortBySky(nights.filter(({ freeSeats }) => freeSeats >= people))[0];

// A noite que ganha o selo "Melhor céu". Com o céu fechado em todas, ninguém ganha
export function bestNight(nights: Night[]): Night | undefined {
  const [best] = sortBySky(nights);
  return best?.sky.status === "available" && best.sky.level !== "poor" ? best : undefined;
}
