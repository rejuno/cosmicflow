import { describe, expect, it } from "vitest";
import { cancelAnswer, cancelDependsOnSky, freeSeats } from "../../src/domain/bookings.ts";

const startsAt = new Date("2027-01-15T20:30:00-03:00");
const MINUTE = 60 * 1000;
const before = (hours: number, minutes = 0) =>
  new Date(startsAt.getTime() - (hours * 60 + minutes) * MINUTE);
const ask = (now: Date, sky: "good" | "fair" | "poor" | null = "good", status = "confirmed") =>
  cancelAnswer({ now, startsAt, status: status as "confirmed", sky, checkedIn: false });

describe("cancelar a reserva", () => {
  it("depois da chegada marcada, não dá mais, nem com o céu fechado", () => {
    const now = before(5);
    const request = { now, startsAt, status: "confirmed", sky: "poor", checkedIn: true } as const;
    expect(cancelAnswer(request)).toBe("checked_in");
  });

  it.each([
    ["48h01 antes", before(48, 1), "in_time"],
    ["48h em ponto", before(48), "in_time"],
    ["47h59 antes", before(47, 59), "too_late"],
    ["1 minuto antes", before(0, 1), "too_late"],
    ["na hora do passeio", startsAt, "started"],
  ])("com o céu bom, %s", (_name, now, answer) => {
    expect(ask(now)).toBe(answer);
  });

  it.each([
    ["47h59 antes", before(47, 59), "bad_sky"],
    ["1 minuto antes", before(0, 1), "bad_sky"],
    ["na hora do passeio", startsAt, "started"],
  ])("com o céu fechado, %s", (_name, now, answer) => {
    expect(ask(now, "poor")).toBe(answer);
  });

  it("céu médio não abre a exceção, e sem previsão o sistema não adivinha", () => {
    expect(ask(before(10), "fair")).toBe("too_late");
    expect(ask(before(10), null)).toBe("sky_unknown");
    expect(ask(before(50), null)).toBe("in_time");
  });

  it("uma reserva já cancelada continua cancelada", () => {
    expect(ask(before(50), "good", "cancelled")).toBe("already_cancelled");
  });

  it("se a agência mudou a noite, o cliente pode sair fora do prazo", () => {
    expect(ask(before(1), "good", "awaiting_customer")).toBe("in_time");
  });

  it("a previsão só é buscada entre as 48 horas e o começo", () => {
    expect(
      [before(48), before(47, 59), before(0, 1), startsAt].map((now) =>
        cancelDependsOnSky(startsAt, now),
      ),
    ).toEqual([false, true, true, false]);
  });
});

it("vagas livres nunca ficam negativas", () => {
  expect(freeSeats(5, [{ people: 2 }, { people: 1 }])).toBe(2);
  expect(freeSeats(2, [{ people: 4 }])).toBe(0);
});
