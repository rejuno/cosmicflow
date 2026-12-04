import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import request from "supertest";

// Dublês criados ANTES dos mocks, para os mocks poderem usá-los
const mocks = vi.hoisted(() => ({
  fetchApod: vi.fn(),
  translate: vi.fn(),
}));

// Só o fetchApod vira dublê; o resto do nasa.js (validação de data) continua de verdade
vi.mock("../../src/lib/nasa.js", async (importOriginal) => ({
  ...(await importOriginal()),
  fetchApod: mocks.fetchApod,
}));

vi.mock("../../src/lib/translator.js", () => ({
  SUPPORTED_LANGUAGES: ["pt", "es", "ja"],
  translate: mocks.translate,
}));

// Um APOD falso, no formato que a NASA devolve (com um campo a mais: hdurl)
const FAKE_APOD = {
  date: "2010-03-03",
  title: "The Stars",
  explanation: "Where did all the stars go?",
  url: "https://exemplo.com/apod.jpg",
  media_type: "image",
  hdurl: "https://exemplo.com/apod-hd.jpg",
};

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

describe("GET /api/apod", () => {
  it("responde 400 com data inválida, sem chamar a NASA", async () => {
    const app = await loadApp();
    const res = await request(app).get("/api/apod?date=2024-02-30");

    expect(res.status).toBe(400);
    expect(mocks.fetchApod).not.toHaveBeenCalled();
  });

  it("responde 200 em inglês, só com os campos que o front usa", async () => {
    mocks.fetchApod.mockResolvedValue(FAKE_APOD);
    const app = await loadApp();
    const res = await request(app).get("/api/apod?date=2010-03-03");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      date: "2010-03-03",
      title: "The Stars",
      explanation: "Where did all the stars go?",
      url: "https://exemplo.com/apod.jpg",
      media_type: "image",
    });
    expect(mocks.translate).not.toHaveBeenCalled();
  });

  it("responde 502 quando a NASA falha", async () => {
    mocks.fetchApod.mockResolvedValue(null);
    const app = await loadApp();
    const res = await request(app).get("/api/apod?date=2010-03-03");

    expect(res.status).toBe(502);
  });

  it("guarda no cache: a segunda chamada não vai à NASA", async () => {
    mocks.fetchApod.mockResolvedValue(FAKE_APOD);
    const app = await loadApp();
    await request(app).get("/api/apod?date=2010-03-03");
    await request(app).get("/api/apod?date=2010-03-03");

    expect(mocks.fetchApod).toHaveBeenCalledTimes(1);
  });

  it("não guarda falha no cache: tenta a NASA de novo", async () => {
    mocks.fetchApod.mockResolvedValue(null);
    const app = await loadApp();
    await request(app).get("/api/apod?date=2010-03-03");
    await request(app).get("/api/apod?date=2010-03-03");

    expect(mocks.fetchApod).toHaveBeenCalledTimes(2);
  });

  it("sem data, usa o APOD de ontem quando o de hoje falha (plano B)", async () => {
    mocks.fetchApod.mockResolvedValueOnce(null).mockResolvedValueOnce(FAKE_APOD);
    const app = await loadApp();
    const res = await request(app).get("/api/apod");

    expect(res.status).toBe(200);
    expect(mocks.fetchApod).toHaveBeenCalledTimes(2);
  });

  it("traduz título e explicação quando pede lang=pt", async () => {
    mocks.fetchApod.mockResolvedValue(FAKE_APOD);
    mocks.translate.mockImplementation(async (text, lang) => `[${lang}] ${text}`);
    const app = await loadApp();
    const res = await request(app).get("/api/apod?date=2010-03-03&lang=pt");

    expect(res.status).toBe(200);
    expect(res.body.title).toBe("[pt] The Stars");
    expect(res.body.explanation).toBe("[pt] Where did all the stars go?");
  });

  it("se a tradução falha, entrega em inglês e tenta traduzir de novo depois", async () => {
    mocks.fetchApod.mockResolvedValue(FAKE_APOD);
    mocks.translate.mockResolvedValue(null);
    const app = await loadApp();
    const res = await request(app).get("/api/apod?date=2010-03-03&lang=pt");
    await request(app).get("/api/apod?date=2010-03-03&lang=pt");

    expect(res.status).toBe(200);
    expect(res.body.title).toBe("The Stars");
    expect(mocks.translate).toHaveBeenCalledTimes(4);
  });
});

describe("GET /api/apod de hoje quando a NASA falha (stale-if-error)", () => {
  afterEach(() => vi.useRealTimers());

  it("sem nenhum APOD guardado, entrega o APOD reserva do repositório", async () => {
    mocks.fetchApod.mockResolvedValue(null);
    const app = await loadApp();
    const res = await request(app).get("/api/apod");

    expect(res.status).toBe(200);
    expect(res.body.date).toBe("2019-04-11");
    expect(res.body.title).toBe("First Horizon Scale Image of a Black Hole");
  });

  it("com um APOD bom já vencido, entrega ele em vez do reserva", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    mocks.fetchApod.mockResolvedValueOnce(FAKE_APOD); // 1ª vez: a NASA responde
    const app = await loadApp();
    await request(app).get("/api/apod");

    vi.advanceTimersByTime(2 * 60 * 60 * 1000); // 2 horas depois: o cache venceu...
    mocks.fetchApod.mockResolvedValue(null); // ...e a NASA caiu (hoje e ontem)
    const res = await request(app).get("/api/apod");

    expect(res.status).toBe(200);
    expect(res.body.title).toBe("The Stars");
    expect(mocks.fetchApod).toHaveBeenCalledTimes(3); // 1 + hoje e ontem
  });

  it("depois de servir o vencido, só tenta a NASA de novo em 5 minutos", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    mocks.fetchApod.mockResolvedValue(null);
    const app = await loadApp();
    await request(app).get("/api/apod"); // falha: hoje e ontem (2 chamadas)
    await request(app).get("/api/apod"); // dentro dos 5 min: não vai à NASA
    expect(mocks.fetchApod).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(5 * 60 * 1000 + 1);
    await request(app).get("/api/apod"); // passou: tenta de novo
    expect(mocks.fetchApod).toHaveBeenCalledTimes(4);
  });
});
