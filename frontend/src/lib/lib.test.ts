import { describe, expect, it } from "vitest";
import { addDays, formatDay, formatPrice, formatScore, formatTime, formatWeekday } from "./format";
import { moonName, moonPhase } from "./moon";

describe("Números e datas em português", () => {
  it("a nota sempre tem uma casa, com vírgula", () => {
    expect(formatScore(9)).toBe("9,0");
    expect(formatScore(4.2)).toBe("4,2");
  });

  it("o preço só mostra centavos quando existem", () => {
    // O Intl separa o R$ com um espaço que não quebra linha
    expect(formatPrice(18000).replace(/\s/, " ")).toBe("R$ 180");
    expect(formatPrice(18050).replace(/\s/, " ")).toBe("R$ 180,50");
  });

  it("a data não muda de dia por causa do fuso, e a hora é a de Brasília", () => {
    expect(formatDay("2027-01-05")).toBe("05/01");
    expect(formatWeekday("2026-12-24")).toBe("Qui");
    expect(formatTime("2026-12-24T22:30:00.000Z")).toBe("19:30");
  });

  it("somar dias atravessa o mês e o ano", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });
});

describe("Fase da Lua", () => {
  it("acerta a Lua cheia e a nova de datas conhecidas", () => {
    expect(moonName(moonPhase("2026-12-23"))).toBe("Lua cheia");
    expect(moonName(moonPhase("2027-01-07"))).toBe("Lua nova");
  });
});
