// Comparado com datas que os astrônomos já publicaram
import { describe, expect, it } from "vitest";
import { nextMoon } from "./moon";
import { distanceFromEarth, favoritePlanet, skyPlanetsOn, type VisiblePlanet } from "./planets";

const see = (key: VisiblePlanet, date: string) => skyPlanetsOn(date).find((p) => p.key === key)!;

describe("Os planetas", () => {
  it.each([
    ["jupiter", "2026-01-10", 4.23],
    ["mars", "2027-02-19", 0.678],
  ] as const)("na oposição, %s aparece a noite toda e está perto", (key, date, distance) => {
    expect(see(key, date)).toMatchObject({ visible: true, sighting: { when: "all_night" } });
    expect(distanceFromEarth(key, date)).toBeCloseTo(distance, 1);
  });

  it("Saturno também, em outubro de 2026", () => {
    expect(see("saturn", "2026-10-04").sighting.when).toBe("all_night");
  });

  it("atrás do Sol, Vênus não aparece", () => {
    expect(see("venus", "2026-01-06")).toMatchObject({
      visible: false,
      sighting: { when: "hidden" },
    });
  });

  it("no auge da tarde, Vênus se vê ao anoitecer; no da manhã, só de madrugada", () => {
    expect(see("venus", "2026-08-15")).toMatchObject({
      visible: true,
      sighting: { when: "until" },
    });
    expect(see("venus", "2027-01-03")).toMatchObject({
      visible: false,
      sighting: { when: "from" },
    });
  });

  it("a página abre com um planeta que dá para ver", () => {
    expect(favoritePlanet("2026-01-10")).toBe("jupiter");
    expect(favoritePlanet("2026-10-04")).toBe("saturn");
  });
});

describe("A próxima Lua", () => {
  it("acha a Lua nova e a cheia com até um dia de diferença", () => {
    // Nova em 7/1/2027 e cheia em 22/1/2027
    expect(["2027-01-07", "2027-01-08"]).toContain(nextMoon("new", "2026-12-28").date);
    expect(["2027-01-21", "2027-01-22", "2027-01-23"]).toContain(
      nextMoon("full", "2026-12-28").date,
    );
  });
  it("nunca é hoje", () => {
    const { date } = nextMoon("new", "2026-12-28");
    expect(nextMoon("new", date).days).toBeGreaterThan(25);
  });
});
