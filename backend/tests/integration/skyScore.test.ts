import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import request from "supertest";

// O serviço é de mentira: aqui só interessa a "porta" (validação e respostas)
const mocks = vi.hoisted(() => ({ getSkyScore: vi.fn() }));
vi.mock("../../src/services/skyScore.js", () => ({ getSkyScore: mocks.getSkyScore }));

const { default: app } = await import("../../src/app.js");

const RESULT = { date: "2026-12-05", score: 8.2, cloudCover: 20 };

beforeEach(() => {
  vi.resetAllMocks();
  // "Agora" fixo: 05/12/2026 às 15h UTC (12h no Rio)
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-05T15:00:00Z"));
});
afterEach(() => vi.useRealTimers());

describe("GET /v1/sky-score", () => {
  it("responde 200 com a nota do serviço", async () => {
    mocks.getSkyScore.mockResolvedValue(RESULT);

    const res = await request(app).get("/v1/sky-score?lat=-22.9&lon=-43.2&date=2026-12-05");

    expect(res.status).toBe(200);
    expect(res.body).toEqual(RESULT);
    expect(mocks.getSkyScore).toHaveBeenCalledWith(-22.9, -43.2, "2026-12-05");
  });

  it("sem data, usa a noite de HOJE no lugar pedido", async () => {
    mocks.getSkyScore.mockResolvedValue(RESULT);

    await request(app).get("/v1/sky-score?lat=-22.9&lon=-43.2");

    expect(mocks.getSkyScore).toHaveBeenCalledWith(-22.9, -43.2, "2026-12-05");
  });

  it("'hoje' depende do fuso: no Japão já é dia 6", async () => {
    mocks.getSkyScore.mockResolvedValue(RESULT);

    // 1h UTC do dia 6 = 10h em Tóquio (+9h), e ainda dia 5 no Rio
    vi.setSystemTime(new Date("2026-12-06T01:00:00Z"));
    await request(app).get("/v1/sky-score?lat=35.7&lon=139.7");

    expect(mocks.getSkyScore).toHaveBeenCalledWith(35.7, 139.7, "2026-12-06");
  });

  it("aceita até 7 noites à frente e recusa a 8ª", async () => {
    mocks.getSkyScore.mockResolvedValue(RESULT);

    const ok = await request(app).get("/v1/sky-score?lat=-22.9&lon=-43.2&date=2026-12-12");
    const tooFar = await request(app).get("/v1/sky-score?lat=-22.9&lon=-43.2&date=2026-12-13");

    expect(ok.status).toBe(200);
    expect(tooFar.status).toBe(400);
    expect(tooFar.body.details.date).toBe(
      "A data deve estar entre 2026-12-05 e 2026-12-12 (hoje + 7 noites)",
    );
  });

  it("recusa data no passado", async () => {
    const res = await request(app).get("/v1/sky-score?lat=-22.9&lon=-43.2&date=2026-12-04");

    expect(res.status).toBe(400);
    expect(mocks.getSkyScore).not.toHaveBeenCalled();
  });

  it("às 2h da manhã, sem data, dá a nota da noite que está acontecendo", async () => {
    mocks.getSkyScore.mockResolvedValue(RESULT);
    vi.setSystemTime(new Date("2026-12-06T05:00:00Z")); // 2h no Rio

    await request(app).get("/v1/sky-score?lat=-22.9&lon=-43.2");

    expect(mocks.getSkyScore).toHaveBeenCalledWith(-22.9, -43.2, "2026-12-05");
  });

  it("data que não existe e latitude impossível: 400, nunca 500", async () => {
    const day = await request(app).get("/v1/sky-score?lat=-22.9&lon=-43.2&date=2026-12-32");
    const lat = await request(app).get("/v1/sky-score?lat=999&lon=-43.2&date=2026-12-05");

    expect([day.status, lat.status]).toEqual([400, 400]);
  });

  it("sem lat e lon: 400", async () => {
    const res = await request(app).get("/v1/sky-score");

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.details).sort()).toEqual(["lat", "lon"]);
  });

  it("lugar onde não escurece: 200 com score null e o motivo", async () => {
    mocks.getSkyScore.mockResolvedValue({
      date: "2026-12-05",
      score: null,
      reason: "não escurece",
    });

    const res = await request(app).get("/v1/sky-score?lat=69.65&lon=18.96");

    expect(res.status).toBe(200);
    expect(res.body.score).toBeNull();
  });

  it("previsão do tempo fora do ar: 502", async () => {
    mocks.getSkyScore.mockResolvedValue(null);

    const res = await request(app).get("/v1/sky-score?lat=-22.9&lon=-43.2");

    expect(res.status).toBe(502);
  });

  it("também tem limite de pedidos (cabeçalho RateLimit)", async () => {
    mocks.getSkyScore.mockResolvedValue(RESULT);

    const res = await request(app).get("/v1/sky-score?lat=-22.9&lon=-43.2");

    expect(res.headers["ratelimit-policy"]).toBeDefined();
  });
});
