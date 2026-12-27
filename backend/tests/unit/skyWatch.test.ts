import { expect, it } from "vitest";
import { isLate, needsAlert, shouldTell } from "../../src/domain/skyWatch.ts";

const NOW = new Date("2027-01-10T12:00:00Z");
const hoursAgo = (hours: number) => new Date(NOW.getTime() - hours * 60 * 60 * 1000);

it.each([
  ["nota abaixo do limite, com reservas", { people: 1, score: 3.9, limit: 4 }, true],
  ["nota igual ao limite", { people: 1, score: 4, limit: 4 }, false],
  ["ninguém reservou", { people: 0, score: 1, limit: 4 }, false],
  ["a dona pediu um limite mais alto", { people: 1, score: 5, limit: 6 }, true],
])("alerta: %s", (_name, night, expected) => {
  expect(needsAlert(night)).toBe(expected);
});

it.each([
  ["melhorou e há vaga", { score: 4, hasBooking: false, freeSeats: 1 }, true],
  ["ainda ruim", { score: 3.9, hasBooking: true, freeSeats: 5 }, false],
  ["lotada, sem reserva", { score: 9, hasBooking: false, freeSeats: 0 }, false],
  ["lotada, mas a pessoa já vai", { score: 9, hasBooking: true, freeSeats: 0 }, true],
])("aviso ao cliente: %s", (_name, watch, expected) => {
  expect(shouldTell(watch)).toBe(expected);
});

it("o robô está atrasado depois de 30 horas, ou se nunca veio", () => {
  expect(isLate(hoursAgo(30), NOW)).toBe(false);
  expect(isLate(hoursAgo(31), NOW)).toBe(true);
  expect(isLate(null, NOW)).toBe(true);
});
