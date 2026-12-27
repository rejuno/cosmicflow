import { describe, expect, it } from "vitest";
import { addDays, monthRange } from "../../src/domain/agencyDay.ts";
import { decisionFor, listDecisions, received, toReceive } from "../../src/domain/agenda.ts";
import { planBookings } from "../../src/domain/sampleNights.ts";

const NOW = new Date("2026-12-26T12:00:00Z");
const sky = (level: "good" | "fair" | "poor") => ({
  status: "available" as const,
  score: level === "poor" ? 3 : 5,
  level,
});
const night = (hours: number, takenSeats: number, level?: "good" | "fair" | "poor") => ({
  startsAt: new Date(NOW.getTime() + hours * 60 * 60 * 1000).toISOString(),
  seats: 10,
  takenSeats,
  sky: level ? sky(level) : { status: "too_early" as const },
});

describe("o que pede uma decisão da dona", () => {
  it.each([
    ["céu fechado com gente reservada", night(48, 1, "poor"), "closed_sky"],
    ["céu fechado e ninguém reservou", night(48, 0, "poor"), null],
    ["ainda sem previsão", night(48, 0), null],
    ["poucas reservas a 5 dias", night(120, 3, "good"), "few_bookings"],
    ["poucas reservas, mas ainda há tempo", night(121, 3, "good"), null],
    ["40% das vagas já basta", night(120, 4, "fair"), null],
  ])("%s", (_name, item, expected) => {
    expect(decisionFor(item, NOW)).toBe(expected);
  });

  it("com um limite mais alto, uma nota média também pede decisão", () => {
    expect(decisionFor(night(48, 4, "fair"), NOW, 6)).toBe("closed_sky");
  });

  it("céu fechado vem antes, mesmo em uma noite mais longe", () => {
    const [near, far] = [night(24, 0, "good"), night(96, 4, "poor")];
    expect(listDecisions([near, far], NOW).map(({ night }) => night)).toEqual([far, near]);
  });
});

it("a receber soma o preço combinado em cada reserva", () => {
  const bookings = [
    { people: 2, unitPriceCents: 18000 },
    { people: 1, unitPriceCents: 20000 },
  ];
  expect(toReceive(bookings)).toBe(56000);
  const payments = [{ amountCents: 36000 }];
  const day = [
    { people: 2, unitPriceCents: 18000, payments, attendance: "came" as const },
    { people: 1, unitPriceCents: 20000, payments: [], attendance: "missed" as const },
    { people: 1, unitPriceCents: 18000, payments: [], attendance: null },
  ];
  expect([toReceive(day), received(day)]).toEqual([18000, 36000]);
});

it.each([
  ["2027-02", "2027-02-28"],
  ["2028-02", "2028-02-29"],
  ["2026-12", "2026-12-31"],
])("o mês %s termina em %s", (month, to) => {
  expect(monthRange(month)).toEqual({ from: `${month}-01`, to });
});

it("somar dias passa pela virada do ano", () => {
  expect(addDays("2026-12-26", 7)).toBe("2027-01-02");
});

// A ordem das noites muda com a hora: cada tamanho de passeio passa por todas as posições
it.each([6, 10, 12])("com %i vagas, sempre cabem mais 2, e ninguém se repete", (total) => {
  const nights = Array.from({ length: 20 }, () => ({ seats: total }));
  const bookings = planBookings(nights, 6);
  for (const [i, { seats }] of nights.entries()) {
    const mine = bookings.filter((b) => b.night === i);
    expect(mine.reduce((sum, { people }) => sum + people, 0)).toBeLessThanOrEqual(seats - 2);
    expect(new Set(mine.map((b) => b.customer)).size).toBe(mine.length);
  }
});
