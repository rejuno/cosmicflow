import { describe, it, expect, vi, beforeEach } from "vitest";

// O MET Norway é de mentira; a noite e a receita são de verdade (contas sem internet)
const mocks = vi.hoisted(() => ({ fetchCloudCover: vi.fn() }));
vi.mock("../../src/lib/metNorway.js", () => ({ fetchCloudCover: mocks.fetchCloudCover }));

// Previsão falsa: hora a hora, de 08/12 a 11/12/2026, com nuvens de noite e de dia
function forecast({ night, day }, expiresAt = null) {
  const points = [];
  for (let t = Date.UTC(2026, 11, 8); t < Date.UTC(2026, 11, 11); t += 60 * 60 * 1000) {
    const hourInRio = (new Date(t).getUTCHours() + 24 - 3) % 24;
    const isNight = hourInRio >= 20 || hourInRio < 4;
    points.push({ time: t, cloudCover: isNight ? night : day });
  }
  return { points, expiresAt };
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
  it("noite limpa e Lua nova: nota 10, céu bom", async () => {
    mocks.fetchCloudCover.mockResolvedValue(forecast({ night: 0, day: 0 }));

    const result = await getSkyScore(...RIO, NEW_MOON);

    expect(result.score).toBe(10);
    expect(result.level).toBe("good");
    expect(result.cloudCover).toBe(0);
    expect(result.moonIllumination).toBeLessThan(5);
  });

  it("só conta as nuvens da NOITE: um dia nublado não estraga a nota", async () => {
    mocks.fetchCloudCover.mockResolvedValue(forecast({ night: 0, day: 100 }));

    const result = await getSkyScore(...RIO, NEW_MOON);

    expect(result.score).toBe(10);
  });

  it("noite toda nublada: nota 0, céu fechado", async () => {
    mocks.fetchCloudCover.mockResolvedValue(forecast({ night: 100, day: 0 }));

    const result = await getSkyScore(...RIO, NEW_MOON);

    expect(result.score).toBe(0);
    expect(result.level).toBe("poor");
    expect(result.cloudCover).toBe(100);
  });

  it("lugar onde não escurece: score null com o motivo, sem chamar a previsão", async () => {
    const result = await getSkyScore(69.65, 18.96, "2026-06-21"); // Noruega no verão

    expect(result).toEqual({
      date: "2026-06-21",
      score: null,
      reason: "Neste lugar e data o céu não escurece",
    });
    expect(mocks.fetchCloudCover).not.toHaveBeenCalled();
  });

  it("previsão fora do ar: devolve null", async () => {
    mocks.fetchCloudCover.mockResolvedValue(null);

    expect(await getSkyScore(...RIO, NEW_MOON)).toBeNull();
  });

  it("guarda a previsão: o mesmo lugar (até ~1 km de diferença) não busca de novo", async () => {
    mocks.fetchCloudCover.mockResolvedValue(forecast({ night: 0, day: 0 }));

    await getSkyScore(-22.9, -43.2, NEW_MOON);
    await getSkyScore(-22.901, -43.199, "2026-12-10");

    expect(mocks.fetchCloudCover).toHaveBeenCalledTimes(1);
  });

  it("pedidos ao mesmo tempo dividem uma busca só", async () => {
    mocks.fetchCloudCover.mockResolvedValue(forecast({ night: 0, day: 0 }));

    await Promise.all([
      getSkyScore(...RIO, NEW_MOON),
      getSkyScore(...RIO, "2026-12-10"),
      getSkyScore(...RIO, NEW_MOON),
    ]);

    expect(mocks.fetchCloudCover).toHaveBeenCalledTimes(1);
  });

  it("só busca de novo depois da hora que o MET pediu", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const twoHours = 2 * 60 * 60 * 1000;
    mocks.fetchCloudCover.mockResolvedValue(forecast({ night: 0, day: 0 }, Date.now() + twoHours));

    await getSkyScore(...RIO, NEW_MOON);
    vi.advanceTimersByTime(twoHours - 1);
    await getSkyScore(...RIO, NEW_MOON);
    expect(mocks.fetchCloudCover).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    await getSkyScore(...RIO, NEW_MOON);
    expect(mocks.fetchCloudCover).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("depois de uma falha, espera 5 minutos antes de pedir de novo", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    mocks.fetchCloudCover.mockResolvedValue(null);

    await getSkyScore(...RIO, NEW_MOON);
    await getSkyScore(...RIO, NEW_MOON); // dentro dos 5 min: nem tenta
    expect(mocks.fetchCloudCover).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(5 * 60 * 1000 + 1);
    await getSkyScore(...RIO, NEW_MOON); // passou: tenta de novo
    expect(mocks.fetchCloudCover).toHaveBeenCalledTimes(2);
    vi.useRealTimers();
  });

  it("noite curta sem nenhum ponto da previsão dentro: usa o ponto mais perto do meio", async () => {
    // Londres no verão: escuro só das ~22h20 à ~1h40 (UTC). O único ponto é às 3h, fora da noite
    mocks.fetchCloudCover.mockResolvedValue({
      points: [{ time: Date.UTC(2026, 5, 22, 3), cloudCover: 100 }],
      expiresAt: null,
    });

    const result = await getSkyScore(51.5, -0.1, "2026-06-21");

    expect(result.cloudCover).toBe(100);
  });
});
