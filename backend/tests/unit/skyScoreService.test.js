import { describe, it, expect, vi, beforeEach } from "vitest";

// A Open-Meteo é de mentira; a noite e a receita são de verdade (contas sem internet)
const mocks = vi.hoisted(() => ({ fetchCloudCover: vi.fn() }));
vi.mock("../../src/lib/openMeteo.js", () => ({ fetchCloudCover: mocks.fetchCloudCover }));

// Previsão falsa: hora a hora, de 08/12 a 11/12/2026, com nuvens de noite e de dia
function forecast({ night, day }) {
  const hours = [];
  for (let t = Date.UTC(2026, 11, 8); t < Date.UTC(2026, 11, 11); t += 60 * 60 * 1000) {
    const hourInRio = (new Date(t).getUTCHours() + 24 - 3) % 24;
    const isNight = hourInRio >= 20 || hourInRio < 4;
    hours.push({ time: t, cloudCover: isNight ? night : day });
  }
  return hours;
}

const RIO = [-22.9, -43.2];
const NEW_MOON = "2026-12-09"; // Lua nova: só as nuvens mudam a nota

let getSkyScore;
beforeEach(async () => {
  vi.resetModules(); // cache vazio a cada teste
  vi.resetAllMocks();
  ({ getSkyScore } = await import("../../src/services/skyScore.js"));
});

describe("getSkyScore (serviço)", () => {
  it("noite limpa e Lua nova: nota 10", async () => {
    mocks.fetchCloudCover.mockResolvedValue(forecast({ night: 0, day: 0 }));

    const result = await getSkyScore(...RIO, NEW_MOON);

    expect(result.score).toBe(10);
    expect(result.cloudCover).toBe(0);
    expect(result.moonIllumination).toBeLessThan(5);
  });

  it("só conta as nuvens da NOITE: um dia nublado não estraga a nota", async () => {
    mocks.fetchCloudCover.mockResolvedValue(forecast({ night: 0, day: 100 }));

    const result = await getSkyScore(...RIO, NEW_MOON);

    expect(result.score).toBe(10);
  });

  it("noite toda nublada: nota 3", async () => {
    mocks.fetchCloudCover.mockResolvedValue(forecast({ night: 100, day: 0 }));

    const result = await getSkyScore(...RIO, NEW_MOON);

    expect(result.score).toBe(3);
    expect(result.cloudCover).toBe(100);
  });

  it("lugar onde não escurece: score null com o motivo, sem chamar a Open-Meteo", async () => {
    const result = await getSkyScore(69.65, 18.96, "2026-06-21"); // Noruega no verão

    expect(result).toEqual({
      date: "2026-06-21",
      score: null,
      reason: "Neste lugar e data o céu não escurece",
    });
    expect(mocks.fetchCloudCover).not.toHaveBeenCalled();
  });

  it("Open-Meteo fora do ar: devolve null", async () => {
    mocks.fetchCloudCover.mockResolvedValue(null);

    expect(await getSkyScore(...RIO, NEW_MOON)).toBeNull();
  });

  it("guarda a previsão: o mesmo lugar (até ~1 km de diferença) não busca de novo", async () => {
    mocks.fetchCloudCover.mockResolvedValue(forecast({ night: 0, day: 0 }));

    await getSkyScore(-22.9, -43.2, NEW_MOON);
    await getSkyScore(-22.901, -43.199, "2026-12-10");

    expect(mocks.fetchCloudCover).toHaveBeenCalledTimes(1);
  });
});