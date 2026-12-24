import { describe, it, expect } from "vitest";
import { skyScore } from "../../src/domain/skyScore.js";

describe("skyScore (nota do céu de 0 a 10)", () => {
  it("céu sem nuvens e sem Lua: nota 10", () => {
    expect(skyScore({ cloudCover: 0, moonIllumination: 0, moonUpFraction: 0 })).toBe(10);
  });

  it("céu todo nublado, sem Lua: nota 3 (só a escuridão conta)", () => {
    expect(skyScore({ cloudCover: 100, moonIllumination: 0, moonUpFraction: 0 })).toBe(3);
  });

  it("sem nuvens, Lua cheia a noite toda: nota 7 (só o céu limpo conta)", () => {
    expect(skyScore({ cloudCover: 0, moonIllumination: 1, moonUpFraction: 1 })).toBe(7);
  });

  it("arredonda para 1 casa decimal (33% de nuvens → 7.7)", () => {
    expect(skyScore({ cloudCover: 33, moonIllumination: 0, moonUpFraction: 0 })).toBe(7.7);
  });

  it("Lua cheia por pouco tempo atrapalha pouco (20% da noite → 9.4)", () => {
    expect(skyScore({ cloudCover: 0, moonIllumination: 1, moonUpFraction: 0.2 })).toBe(9.4);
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
