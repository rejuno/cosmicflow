import { describe, it, expect, afterEach, vi } from "vitest";
import express from "express";
import request from "supertest";
import app from "../../src/app.js";
import { isAllowedOrigin } from "../../src/middlewares/cors.js";
import { createApiLimiter } from "../../src/middlewares/rateLimit.js";
// Desfaz as variáveis de ambiente que cada teste trocou
afterEach(() => vi.unstubAllEnvs());

describe("helmet", () => {
  it("coloca cabeçalhos de segurança e esconde o 'X-Powered-By: Express'", async () => {
    const res = await request(app).get("/health");

    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});


describe("CORS", () => {
  it("libera os sites da lista ALLOWED_ORIGINS e os previews da Vercel", () => {
    vi.stubEnv("ALLOWED_ORIGINS", "https://cosmicflow-eta.vercel.app, http://localhost:5173");

    expect(isAllowedOrigin("https://cosmicflow-eta.vercel.app")).toBe(true);
    expect(isAllowedOrigin("http://localhost:5173")).toBe(true);
    expect(isAllowedOrigin("https://cosmicflow-abc123-es4a4s-projects.vercel.app")).toBe(true);
  });

  it("bloqueia outros sites, inclusive imitações do endereço", () => {
    vi.stubEnv("ALLOWED_ORIGINS", "https://cosmicflow-eta.vercel.app");

    expect(isAllowedOrigin("https://site-malicioso.com")).toBe(false);
    expect(isAllowedOrigin("https://cosmicflow-abc-outra-pessoa.vercel.app")).toBe(false);
    expect(isAllowedOrigin("https://cosmicflow-eta.vercel.app.golpe.com")).toBe(false);
  });

  it("na resposta: site permitido recebe o cabeçalho de liberação, site estranho não", async () => {
    vi.stubEnv("ALLOWED_ORIGINS", "https://cosmicflow-eta.vercel.app");

    const permitido = await request(app)
      .get("/health")
      .set("Origin", "https://cosmicflow-eta.vercel.app");
    const estranho = await request(app).get("/health").set("Origin", "https://site-malicioso.com");

    expect(permitido.headers["access-control-allow-origin"]).toBe(
      "https://cosmicflow-eta.vercel.app",
    );
    expect(estranho.headers["access-control-allow-origin"]).toBeUndefined();
  });
});


describe("limite de pedidos", () => {
  it("depois do limite responde 429 em JSON", async () => {
    // App de mentira com limite 2, para não precisar fazer 61 pedidos
    const mini = express();
    mini.use(createApiLimiter(2));
    mini.get("/", (req, res) => res.json({ ok: true }));

    expect((await request(mini).get("/")).status).toBe(200);
    expect((await request(mini).get("/")).status).toBe(200);
    const terceiro = await request(mini).get("/");

    expect(terceiro.status).toBe(429);
    expect(terceiro.body).toEqual({ error: "Muitos pedidos. Espere um minuto e tente de novo." });
  });
});