import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import app from "../../src/app.js";

describe("erros centralizados", () => {
  it("rota que não existe responde 404 em JSON (não a página HTML do Express)", async () => {
    const res = await request(app).get("/api/nao-existe");

    expect(res.status).toBe(404);
    expect(res.headers["content-type"]).toMatch(/json/);
    expect(res.body).toEqual({ error: "Rota não encontrada: GET /api/nao-existe" });
  });

  it("JSON mal formado no corpo responde 400, não 500", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const res = await request(app)
      .post("/api/nao-existe")
      .set("Content-Type", "application/json")
      .send("{ isso não é json");

    expect(res.status).toBe(400);
    expect(res.headers["content-type"]).toMatch(/json/);
  });
});
