import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import request from "supertest";
import { readFileSync } from "node:fs";

const mocks = vi.hoisted(() => ({
  fetchWomenAstronauts: vi.fn(),
}));

vi.mock("../../src/lib/wikidata.js", () => ({
  fetchWomenAstronauts: mocks.fetchWomenAstronauts,
}));

const ONE_DAY = 24 * 60 * 60 * 1000;

// Duas astronautas falsas, no formato que o Wikidata devolve
const ANA = { id: "Q1", name: "Ana Teste", profile_image: "https://exemplo.com/ana.jpg" };
const BIA = { id: "Q2", name: "Bia Teste", profile_image: "https://exemplo.com/bia.jpg" };

// A lista reserva de verdade, a mesma que o servidor usa
const FALLBACK = JSON.parse(
  readFileSync(new URL("../../src/data/astronauts.json", import.meta.url), "utf8"),
);

// Carrega um app NOVO, com o cache vazio
async function loadApp() {
  const { default: app } = await import("../../src/app.js");
  return app;
}

beforeEach(() => {
  vi.resetModules();
  vi.resetAllMocks();
  vi.spyOn(console, "log").mockImplementation(() => {});
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.useRealTimers();
});

describe("GET /api/astronaut", () => {
  it("responde 200 com uma astronauta do Wikidata", async () => {
    mocks.fetchWomenAstronauts.mockResolvedValue([ANA]);
    const app = await loadApp();
    const res = await request(app).get("/api/astronaut");

    expect(res.status).toBe(200);
    expect(res.body).toEqual(ANA);
  });

  it("guarda a lista no cache: a segunda chamada não vai ao Wikidata", async () => {
    mocks.fetchWomenAstronauts.mockResolvedValue([ANA]);
    const app = await loadApp();
    await request(app).get("/api/astronaut");
    await request(app).get("/api/astronaut");

    expect(mocks.fetchWomenAstronauts).toHaveBeenCalledTimes(1);
  });

  it("usa a lista reserva do arquivo quando o Wikidata falha", async () => {
    mocks.fetchWomenAstronauts.mockRejectedValue(new Error("Wikidata fora do ar"));
    const app = await loadApp();
    const res = await request(app).get("/api/astronaut");

    expect(res.status).toBe(200);
    expect(FALLBACK).toContainEqual(res.body);
  });

  it("mostra a mesma astronauta o dia todo e troca no dia seguinte", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    mocks.fetchWomenAstronauts.mockResolvedValue([ANA, BIA]);
    const app = await loadApp();

    vi.setSystemTime(10 * ONE_DAY); // dia 10 → posição 10 % 2 = 0
    const manha = await request(app).get("/api/astronaut");
    vi.setSystemTime(10 * ONE_DAY + 12 * 60 * 60 * 1000); // mesmo dia, 12h depois
    const noite = await request(app).get("/api/astronaut");
    vi.setSystemTime(11 * ONE_DAY); // dia 11 → posição 11 % 2 = 1
    const amanha = await request(app).get("/api/astronaut");

    expect(manha.body).toEqual(ANA);
    expect(noite.body).toEqual(ANA);
    expect(amanha.body).toEqual(BIA);
  });
});
