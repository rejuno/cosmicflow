/*
 * O REGISTRO: o que a equipe fez, em palavras. Regra pura.
 * Os nomes e os valores são os do dia da mudança: se o passeio mudar de nome, a linha antiga não muda.
 */
import type { AuditKind } from "../generated/prisma/enums.ts";

type Value = string | number;
export interface Change {
  field: "price" | "usualSeats" | "summary" | "time" | "guide" | "seats";
  from: Value;
  to: Value;
}

interface Details {
  nights_opened: { tour: string; guide: string; dates: string[] };
  night_changed: { tour: string; date: string; changes: Change[] };
  tour_changed: { tour: string; changes: Change[] };
  guide_invited: { person: string };
  access_removed: { person: string };
  access_restored: { person: string };
}
export type AuditEvent = { [K in AuditKind]: { kind: K; details: Details[K] } }[AuditKind];

// Só o que mudou de verdade. Salvar sem mexer em nada não deixa linha no registro
export const changesBetween = (all: Change[]) => all.filter(({ from, to }) => from !== to);

const LIST = new Intl.ListFormat("pt-BR", { type: "conjunction" });
const PRICE = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 0,
});

const money = (value: Value) => PRICE.format(Number(value) / 100);
const day = (date: string) => `${date.slice(8)}/${date.slice(5, 7)}`;

function describeChange({ field, from, to }: Change): string {
  switch (field) {
    case "price":
      return `preço de ${money(from)} para ${money(to)}`;
    case "usualSeats":
      return `vagas de costume de ${from} para ${to}`;
    case "summary":
      return "o resumo";
    case "time":
      return `horário de ${from} para ${to}`;
    case "guide":
      return `guia de ${from} para ${to}`;
    case "seats":
      return `vagas de ${from} para ${to}`;
  }
}
const describeChanges = (changes: Change[]) => LIST.format(changes.map(describeChange));

export function describeEvent({ kind, details }: AuditEvent): string {
  switch (kind) {
    case "nights_opened": {
      const { tour, guide, dates } = details;
      const nights = dates.length === 1 ? "1 noite" : `${dates.length} noites`;
      return `Abriu ${nights} de ${tour}, com ${guide}: ${LIST.format(dates.map(day))}`;
    }
    case "night_changed":
      return `Mudou a noite de ${day(details.date)}, ${details.tour}: ${describeChanges(details.changes)}`;
    case "tour_changed":
      return `Mudou o passeio ${details.tour}: ${describeChanges(details.changes)}`;
    case "guide_invited":
      return `Convidou ${details.person} para a equipe`;
    case "access_removed":
      return `Retirou o acesso de ${details.person}`;
    case "access_restored":
      return `Devolveu o acesso de ${details.person}`;
  }
}
