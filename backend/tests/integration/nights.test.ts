import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

// O banco e a nota são de mentira: aqui interessam a validação e o que acontece sem previsão.
// As consultas são testadas com um banco de verdade em tests/db/catalog.test.ts
const mocks = vi.hoisted(() => ({ findNights: vi.fn(), getSkyScore: vi.fn() }));
vi.mock("../../src/lib/catalog.js", () => ({
  findNights: mocks.findNights,
  findTour: vi.fn(),
  findTours: vi.fn(),
}));
vi.mock("../../src/services/sampleNights.js", () => ({ renewSampleNights: vi.fn() }));
vi.mock("../../src/services/skyScore.js", () => ({ getSkyScore: mocks.getSkyScore }));

const { default: app } = await import("../../src/app.js");

// Uma noite como o banco devolve
function night(date) {
  return {
    id: "7f6f0f0e-0000-4000-8000-000000000001",
    nightDate: new Date(date),
    startsAt: new Date(`${date}T20:30:00-03:00`),
    seats: 10,
    bookings: [{ people: 3 }],
    guide: { name: "Caio Reis" },
    tour: {
      slug: "observacao",
      name: "Observação guiada",
      priceCents: 18000,
      place: { latitude: "-14.1325", longitude: "-47.5103" },
    },
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-05T15:00:00Z")); // meio-dia em Brasília
  mocks.findNights.mockResolvedValue({ nights: [night("2026-12-05")], total: 1 });
  mocks.getSkyScore.mockResolvedValue({ score: 8.2, level: "good" });
});
afterEach(() => vi.useRealTimers());

const firstSky = async () => (await request(app).get("/v1/nights")).body.data[0].sky;

describe("a nota do céu é um extra", () => {
  it("com previsão, a noite vem com a nota", async () => {
    expect(await firstSky()).toEqual({ status: "available", score: 8.2, level: "good" });
  });

  it("previsão fora do ar: responde 200, com a noite sem nota", async () => {
    mocks.getSkyScore.mockResolvedValue(null);

    const res = await request(app).get("/v1/nights");

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].sky).toEqual({ status: "unavailable" });
  });

  it("um erro inesperado na nota também não derruba a lista", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.getSkyScore.mockRejectedValue(new RangeError("cloudCover impossível"));

    expect(await firstSky()).toEqual({ status: "unavailable" });
  });

  it("previsão que não responde: a lista espera 3 segundos, e não para sempre", async () => {
    mocks.getSkyScore.mockReturnValue(new Promise(() => {}));

    const start = performance.now();
    expect(await firstSky()).toEqual({ status: "unavailable" });
    expect(performance.now() - start).toBeLessThan(4000);
  });

  it("daqui a 7 dias tem nota; daqui a 8, ainda não, e nem pergunta", async () => {
    mocks.findNights.mockResolvedValue({
      nights: [night("2026-12-12"), night("2026-12-13")],
      total: 2,
    });

    const { body } = await request(app).get("/v1/nights");

    expect(body.data.map((n) => n.sky.status)).toEqual(["available", "too_early"]);
    expect(mocks.getSkyScore).toHaveBeenCalledTimes(1);
  });
});

describe("validação do /v1/nights", () => {
  it("sem nada: a primeira página, com 20 noites, só do que ainda não começou", async () => {
    await request(app).get("/v1/nights");

    expect(mocks.findNights).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 0, take: 20, startsAfter: new Date() }),
      undefined, // sem cópia: vale a principal
    );
  });

  it("a página 3 de 10 em 10 pula as 20 primeiras", async () => {
    await request(app).get("/v1/nights?page=3&pageSize=10");

    expect(mocks.findNights).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 20, take: 10 }),
      undefined,
    );
  });

  it.each([
    ["page=0", "page"],
    ["page=abc", "page"],
    ["page=1.5", "page"],
    ["pageSize=51", "pageSize"],
    ["from=2027-02-30", "from"],
    ["from=2027-02-01&to=2027-01-01", "to"],
    ["tour=%00", "tour"],
    ["tour=a&tour=b", "tour"],
  ])("recusa ?%s apontando o campo", async (query, field) => {
    const res = await request(app).get(`/v1/nights?${query}`);

    expect(res.status).toBe(400);
    expect(Object.keys(res.body.details)).toEqual([field]);
    expect(mocks.findNights).not.toHaveBeenCalled();
  });
});

describe("/v1/tours", () => {
  it("um nome impossível responde 404, sem chegar ao banco", async () => {
    const res = await request(app).get("/v1/tours/%00");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Passeio não encontrado" });
  });
});
