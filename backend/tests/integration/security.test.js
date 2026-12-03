import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";

describe("helmet", () => {
  it("coloca cabeçalhos de segurança e esconde o 'X-Powered-By: Express'", async () => {
    const res = await request(app).get("/health");

    expect(res.headers["x-content-type-options"]).toBe("nosniff");
    expect(res.headers["x-powered-by"]).toBeUndefined();
  });
});