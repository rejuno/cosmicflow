import { describe, it, expect } from "vitest";
import { localSiderealTime } from "../../src/lib/astronomy.js";

// Momento de referência dos astrônomos (J2000): 1º de janeiro de 2000, 12h UTC
const J2000 = new Date("2000-01-01T12:00:00Z");

describe("localSiderealTime", () => {
  it("em Greenwich, no J2000, vale cerca de 18,697 h", () => {
    expect(localSiderealTime(0, J2000)).toBeCloseTo(18.697, 3);
  });

  it("cada 15° de longitude para leste soma 1 hora", () => {
    expect(localSiderealTime(15, J2000)).toBeCloseTo(19.697, 3);
  });

  it("sempre fica entre 0 e 24 h", () => {
    // 18,697 + 90°/15 = 24,697 → dá a volta para 0,697
    expect(localSiderealTime(90, J2000)).toBeCloseTo(0.697, 3);
    // longitude oeste (negativa): 18,697 − 12 = 6,697
    expect(localSiderealTime(-180, J2000)).toBeCloseTo(6.697, 3);
  });
});
