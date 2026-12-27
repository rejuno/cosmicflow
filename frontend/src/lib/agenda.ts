// REGRAS DE TELA DA AGENDA: puras. O que veio no endereço pode ter sido escrito à mão
import type { AgendaNight } from "../services/types";
import { addMonths, monthOf } from "./month";

const MONTHS_BACK = 2;
const MONTHS_AHEAD = 6;

export const monthLimits = (today: string) => ({
  first: addMonths(monthOf(today), -MONTHS_BACK),
  last: addMonths(monthOf(today), MONTHS_AHEAD),
});

export function chooseMonth(asked: string | null | undefined, today: string): string {
  const { first, last } = monthLimits(today);
  const valid = /^\d{4}-(0[1-9]|1[0-2])$/.test(asked ?? "") && asked! >= first && asked! <= last;
  return valid ? asked! : monthOf(today);
}

// Até onde dá para abrir uma noite. O servidor confere de novo
export const DAYS_AHEAD = 180;

export type Filter = { tour: string; guide: string }; // vazio: todos

export const filterNights = (nights: AgendaNight[], { tour, guide }: Filter) =>
  nights.filter(
    (night) => (!tour || night.tour.slug === tour) && (!guide || night.guide.id === guide),
  );

export function greeting(hour: number): string {
  if (hour < 5 || hour >= 18) return "Boa noite";
  return hour < 12 ? "Bom dia" : "Boa tarde";
}
