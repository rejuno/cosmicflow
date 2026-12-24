import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

// Serviços de mentira: aqui só interessa o que a validação deixa passar
const mocks = vi.hoisted(() => ({
  getApodInLanguage: vi.fn(),
  getSkyChart: vi.fn(),
}));
vi.mock("../../src/services/apod.js", () => ({ getApodInLanguage: mocks.getApodInLanguage }));
vi.mock("../../src/services/sky.js", () => ({ getSkyChart: mocks.getSkyChart }));

const { default: app } = await import("../../src/app.js");

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getApodInLanguage.mockResolvedValue({ title: "ok" });
  mocks.getSkyChart.mockResolvedValue({ imageUrl: "ok" });
});

describe("validação do /api/apod", () => {
  it("data impossível: 400 dizendo que o campo date está errado", async () => {
    const res = await request(app).get("/api/apod?date=2024-02-30");

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Parâmetros inválidos");
    expect(res.body.details).toHaveProperty("date");
    expect(mocks.getApodInLanguage).not.toHaveBeenCalled();
  });

  it("date repetido (?date=a&date=b) vira lista e é recusado", async () => {
    const res = await request(app).get("/api/apod?date=2010-03-03&date=2011-01-01");

    expect(res.status).toBe(400);
  });

  it("idioma conhecido passa como veio", async () => {
    await request(app).get("/api/apod?lang=ja");

    expect(mocks.getApodInLanguage).toHaveBeenCalledWith(undefined, "ja");
  });

  it("idioma desconhecido ou ausente vira inglês, sem erro", async () => {
    const res = await request(app).get("/api/apod?lang=fr");
    await request(app).get("/api/apod");

    expect(res.status).toBe(200);
    expect(mocks.getApodInLanguage).toHaveBeenNthCalledWith(1, undefined, "en");
    expect(mocks.getApodInLanguage).toHaveBeenNthCalledWith(2, undefined, "en");
  });
});

describe("validação do /api/sky", () => {
  it("converte lat e lon de texto para número", async () => {
    await request(app).get("/api/sky?lat=-23.55&lon=-46.63");

    expect(mocks.getSkyChart).toHaveBeenCalledWith(-23.55, -46.63);
  });

  it("latitude fora do globo: 400 com a mensagem do campo", async () => {
    const res = await request(app).get("/api/sky?lat=100&lon=0");

    expect(res.status).toBe(400);
    expect(res.body.details).toEqual({ lat: "Latitude deve estar entre -90 e 90" });
  });

  it("sem lat e lon: 400 apontando os dois campos", async () => {
    const res = await request(app).get("/api/sky");

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.details).sort()).toEqual(["lat", "lon"]);
  });

  it("texto no lugar de número: 400", async () => {
    const res = await request(app).get("/api/sky?lat=abc&lon=0");

    expect(res.status).toBe(400);
    expect(res.body.details.lat).toBe("Latitude é obrigatória e deve ser um número");
  });
});
