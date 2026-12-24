import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import { fetchStarChart } from "../../src/lib/astronomyApi.js";

// Troca o cliente da AstronomyAPI por um dublê (nada sai para a internet)
vi.mock("../../src/lib/astronomyApi.js", () => ({
  fetchStarChart: vi.fn(),
}));

beforeEach(() => {
  // Antes de cada teste: o dublê esquece o que fez no teste anterior
  vi.resetAllMocks();
  // Esconde os console.error do código, para a saída dos testes ficar limpa
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("GET /api/sky", () => {
  it("responde 400 sem latitude e longitude, sem chamar a AstronomyAPI", async () => {
    const res = await request(app).get("/api/sky");

    expect(res.status).toBe(400);
    expect(fetchStarChart).not.toHaveBeenCalled();
  });

  it("responde 400 com latitude fora do globo", async () => {
    const res = await request(app).get("/api/sky?lat=100&lon=0");

    expect(res.status).toBe(400);
    expect(fetchStarChart).not.toHaveBeenCalled();
  });

  it("responde 200 com o endereço da imagem", async () => {
    fetchStarChart.mockResolvedValue({ imageUrl: "https://exemplo.com/ceu.png" });

    const res = await request(app).get("/api/sky?lat=-23.55&lon=-46.63");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ imageUrl: "https://exemplo.com/ceu.png" });
    expect(fetchStarChart).toHaveBeenCalledWith(-23.55, -46.63);
  });

  it("responde 502 quando a AstronomyAPI falha", async () => {
    fetchStarChart.mockResolvedValue(null);

    const res = await request(app).get("/api/sky?lat=-23.55&lon=-46.63");

    expect(res.status).toBe(502);
  });

  it("responde 500 quando acontece um erro inesperado", async () => {
    fetchStarChart.mockRejectedValue(new Error("sem internet"));

    const res = await request(app).get("/api/sky?lat=-23.55&lon=-46.63");

    expect(res.status).toBe(500);
  });
});
