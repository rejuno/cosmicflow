import { describe, it, expect } from "vitest";
import { phaseName, getMoon } from "../../src/services/moon.js";

describe("phaseName", () => {
  it.each([
    [0, "New Moon"],
    [0.99, "New Moon"],
    [0.1, "Waxing Crescent"],
    [0.25, "First Quarter"],
    [0.4, "Waxing Gibbous"],
    [0.5, "Full Moon"],
    [0.6, "Waning Gibbous"],
    [0.75, "Last Quarter"],
    [0.9, "Waning Crescent"],
  ])("fase %s é %s", (phase, name) => {
    expect(phaseName(phase)).toBe(name);
  });
});

describe("getMoon", () => {
  it("reconhece a Lua Cheia de 23/04/2024", () => {
    const moon = getMoon(new Date("2024-04-23T23:49:00Z"));
    expect(moon.moon_phase).toBe("Full Moon");
    expect(moon.illumination).toBe(100);
  });

  it("reconhece a Lua Nova de 08/04/2024 (dia do eclipse solar)", () => {
    const moon = getMoon(new Date("2024-04-08T18:21:00Z"));
    expect(moon.moon_phase).toBe("New Moon");
    expect(moon.illumination).toBe(0);
  });
});
