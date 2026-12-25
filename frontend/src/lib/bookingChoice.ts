/*
 * A NOITE ESCOLHIDA, no endereço: ?passeio=observacao&noite=2026-12-26&pessoas=2
 * Ela atravessa o login assim. Vai a data, e não o id: na demonstração, a mesma noite tem outro id.
 * Como o destino depois do login é montado aqui, um link de fora não consegue levar para outro site.
 */
import { TOURS } from "../content/tours";
import { MAX_PEOPLE } from "./departures";

export type BookingChoice = { tour: string; date: string; people: number };

export function readChoice(params: URLSearchParams): BookingChoice | null {
  const tour = params.get("passeio") ?? "";
  const date = params.get("noite") ?? "";
  const people = Number(params.get("pessoas"));
  const valid =
    TOURS.some(({ slug }) => slug === tour) &&
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isInteger(people) &&
    people >= 1 &&
    people <= MAX_PEOPLE;
  return valid ? { tour, date, people } : null;
}

// O endereço com a escolha junto. Sem escolha, só o endereço
export function withChoice(address: string, choice: BookingChoice | null): string {
  if (!choice) return address;
  const { tour, date, people } = choice;
  const params = new URLSearchParams({ passeio: tour, noite: date, pessoas: String(people) });
  return `${address}?${params}`;
}
