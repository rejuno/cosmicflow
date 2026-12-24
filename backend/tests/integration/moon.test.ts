import { describe, it, expect, vi, afterEach } from "vitest";
import request from "supertest";
import app from "../../src/app.js";

afterEach(() => {
  vi.useRealTimers();
});

describe("GET /api/moon", () => {
  it("responde 200 com a fase calculada (Lua Cheia de 23/04/2024)", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2024-04-23T23:49:00Z"));

    const res = await request(app).get("/api/moon");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ moon_phase: "Full Moon", illumination: 100, phase: 0.5 });
  });
});
