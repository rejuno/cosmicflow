import { describe, it, expect } from "vitest";
import { skyScore, skyLevel } from "../../src/domain/skyScore.js";

describe("skyScore (nota do céu de 0 a 10)", () => {
  it("céu sem nuvens e sem Lua: nota 10", () => {
    expect(skyScore({ cloudCover: 0, moonIllumination: 0, moonUpFraction: 0 })).toBe(10);
  });

  it("céu todo nublado é zero, mesmo sem Lua: a nuvem é uma cortina", () => {
    expect(skyScore({ cloudCover: 100, moonIllumination: 0, moonUpFraction: 0 })).toBe(0);
  });

  it("80% de nuvens, sem Lua: 2.8, céu fechado", () => {
    const score = skyScore({ cloudCover: 80, moonIllumination: 0, moonUpFraction: 0 });

    expect(score).toBe(2.8);
    expect(skyLevel(score)).toBe("poor");
  });

  it("metade do céu com nuvens, sem Lua: 5.7", () => {
    expect(skyScore({ cloudCover: 50, moonIllumination: 0, moonUpFraction: 0 })).toBe(5.7);
  });

  it("sem nuvens, Lua cheia a noite toda: 5.5 (só as estrelas mais fortes)", () => {
    expect(skyScore({ cloudCover: 0, moonIllumination: 1, moonUpFraction: 1 })).toBe(5.5);
  });

  it("Lua cheia por pouco tempo atrapalha pouco (20% da noite → 9.1)", () => {
    expect(skyScore({ cloudCover: 0, moonIllumination: 1, moonUpFraction: 0.2 })).toBe(9.1);
  });

  it("mais nuvens nunca melhoram a nota", () => {
    const scores = Array.from({ length: 101 }, (_, cloudCover) =>
      skyScore({ cloudCover, moonIllumination: 0.5, moonUpFraction: 0.5 }),
    );

    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it.each([
    ["nuvens acima de 100%", { cloudCover: 130, moonIllumination: 0, moonUpFraction: 0 }],
    ["nuvens negativas", { cloudCover: -5, moonIllumination: 0, moonUpFraction: 0 }],
    ["Lua com iluminação negativa", { cloudCover: 0, moonIllumination: -0.5, moonUpFraction: 0 }],
    [
      "Lua no céu em mais de 100% da noite",
      { cloudCover: 0, moonIllumination: 1, moonUpFraction: 1.2 },
    ],
    ["valor que não é número", { cloudCover: NaN, moonIllumination: 0, moonUpFraction: 0 }],
    ["valor faltando", { cloudCover: 0, moonIllumination: 0 }],
  ])("valor impossível (%s): lança RangeError", (_, input) => {
    expect(() => skyScore(input)).toThrow(RangeError);
  });

  it("a mensagem do erro diz qual campo está errado e qual valor chegou", () => {
    expect(() => skyScore({ cloudCover: 130, moonIllumination: 0, moonUpFraction: 0 })).toThrow(
      "cloudCover deve estar entre 0 e 100 (recebido: 130)",
    );
  });

  it("aceita os limites exatos (0 e 100, 0 e 1)", () => {
    expect(skyScore({ cloudCover: 100, moonIllumination: 1, moonUpFraction: 1 })).toBe(0);
  });
});

describe("skyLevel (faixa da nota)", () => {
  it.each([
    [10, "good"],
    [7, "good"],
    [6.9, "fair"],
    [4, "fair"],
    [3.9, "poor"],
    [0, "poor"],
  ])("nota %s: %s", (score, level) => {
    expect(skyLevel(score)).toBe(level);
  });
});
