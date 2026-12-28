import { describe, expect, it } from "vitest";
import { roundTop, shortPrice, stack } from "./finance";

describe("desenho do financeiro", () => {
  it.each([
    [0, 10000],
    [10000, 10000],
    [10001, 20000],
    [250000, 400000],
    [799900, 800000],
    [810000, 1000000],
  ])("%i centavos cabem em %i", (cents, top) => {
    expect(roundTop(cents)).toBe(top);
  });

  it("escreve o valor curto", () => {
    expect([shortPrice(0), shortPrice(50000), shortPrice(250000)]).toEqual([
      "R$ 0",
      "R$ 500",
      "R$ 2,5 mil",
    ]);
  });

  it("empilha sem passar do topo, e pula o que é zero", () => {
    const pieces = stack({ receivedCents: 50, toCheckCents: 0, forecastCents: 50 }, 100, 200);
    expect(pieces.map(({ key, start, size }) => [key, start, size])).toEqual([
      ["receivedCents", 0, 98],
      ["forecastCents", 100, 98],
    ]);
  });
});
