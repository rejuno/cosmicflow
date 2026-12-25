import { describe, expect, it } from "vitest";
import type { Night, NightSky } from "../services/types";
import { bestNight, EVERYTHING, findNights, sortBySky, suggestNight } from "./departures";

const TODAY = "2026-12-24"; // quinta-feira
const scored = (score: number, level: "good" | "fair" | "poor"): NightSky => ({
  status: "available",
  score,
  level,
});

const night = (date: string, extra: Partial<Night> = {}): Night => ({
  id: date,
  date,
  startsAt: `${date}T22:30:00.000Z`,
  seats: 8,
  freeSeats: 8,
  guide: { name: "Caio Reis" },
  tour: { slug: "observacao", name: "Observação guiada", priceCents: 18000 },
  sky: { status: "too_early" },
  ...extra,
});
const dates = (nights: Night[]) => nights.map(({ date }) => date);

describe("busca de saídas", () => {
  const nights = ["2026-12-24", "2026-12-25", "2026-12-27", "2026-12-31", "2027-01-01"].map(
    (date) => night(date),
  );

  it("sem filtro, traz todas", () => {
    expect(findNights(nights, EVERYTHING, TODAY)).toHaveLength(5);
  });

  it("próximos 7 dias inclui o sétimo dia e para nele", () => {
    const found = findNights(nights, { ...EVERYTHING, when: "week" }, TODAY);
    expect(dates(found)).toEqual(["2026-12-24", "2026-12-25", "2026-12-27", "2026-12-31"]);
  });

  it("fim de semana é sexta, sábado e domingo", () => {
    const found = findNights(nights, { ...EVERYTHING, when: "weekend" }, TODAY);
    expect(dates(found)).toEqual(["2026-12-25", "2026-12-27", "2027-01-01"]);
  });

  it("só mostra noite em que o grupo inteiro cabe", () => {
    const small = night("2026-12-25", { freeSeats: 4 });
    expect(findNights([small], { ...EVERYTHING, people: 4 }, TODAY)).toHaveLength(1);
    expect(findNights([small], { ...EVERYTHING, people: 5 }, TODAY)).toHaveLength(0);
  });
});

describe("melhor céu", () => {
  const good = night("2026-12-27", { sky: scored(8.1, "good") });
  const poor = night("2026-12-25", { sky: scored(1.2, "poor") });
  const later = night("2027-01-08");
  const offline = night("2026-12-26", { sky: { status: "unavailable" } });

  it("ordena da maior nota para a menor e deixa por último quem não tem nota", () => {
    expect(sortBySky([poor, later, offline, good])).toEqual([good, poor, offline, later]);
  });

  it("a sugestão é a maior nota em que o grupo cabe", () => {
    const small = night("2026-12-26", { sky: scored(9, "good"), freeSeats: 2 });
    expect(suggestNight([poor, good, small], 2)).toBe(small);
    expect(suggestNight([poor, good, small], 3)).toBe(good);
    expect(suggestNight([poor, good, small], 9)).toBeUndefined();
  });

  it("o selo vai para a maior nota, mas nunca para céu fechado", () => {
    expect(bestNight([poor, good, later])).toBe(good);
    expect(bestNight([poor, later])).toBeUndefined();
    expect(bestNight([])).toBeUndefined();
  });
});
