import { describe, expect, it } from "vitest";
import request from "supertest";
import app from "../../src/app.js";

describe("GET /v1/openapi.json", () => {
  it("descreve as rotas da /v1", async () => {
    const res = await request(app).get("/v1/openapi.json");

    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe("3.1.0");
    expect(Object.keys(res.body.paths)).toEqual([
      "/v1/tours",
      "/v1/tours/{slug}",
      "/v1/nights",
      "/v1/auth/sign-up",
      "/v1/auth/sign-in",
      "/v1/auth/demo",
      "/v1/auth/forgot-password",
      "/v1/auth/reset-password",
      "/v1/auth/confirm-email",
      "/v1/me/confirmation",
      "/v1/auth/sign-out",
      "/v1/auth/two-factor/verify",
      "/v1/auth/two-factor/setup",
      "/v1/auth/two-factor/activate",
      "/v1/auth/two-factor/remove",
      "/v1/me",
      "/v1/me/profile",
      "/v1/me/data",
      "/v1/me/erase",
      "/v1/me/tours",
      "/v1/me/nights",
      "/v1/team",
      "/v1/team/{id}/invite",
      "/v1/team/{id}/access",
      "/v1/activities",
      "/v1/agenda",
      "/v1/agenda/overview",
      "/v1/agenda/options",
      "/v1/agenda/nights",
      "/v1/agenda/nights/{id}",
      "/v1/agenda/nights/{id}/prep",
      "/v1/agenda/nights/{id}/report",
      "/v1/agenda/nights/{id}/swap",
      "/v1/agenda/nights/{id}/swap/refuse",
      "/v1/guide",
      "/v1/guide/nights-done",
      "/v1/guide/days-off",
      "/v1/guide/days-off/{date}",
      "/v1/guide/bookings/{id}/attendance",
      "/v1/guide/bookings/{id}/payment",
      "/v1/agenda/nights/{id}/targets",
      "/v1/agenda/nights/{id}/cancel",
      "/v1/agenda/tours",
      "/v1/agenda/tours/{slug}",
      "/v1/agenda/sky",
      "/v1/agenda/sky/check",
      "/v1/agenda/sky/limit",
      "/v1/agenda/sky/people/{id}",
      "/v1/agenda/bookings",
      "/v1/agenda/finance",
      "/v1/agenda/finance/sheet",
      "/v1/agenda/bookings/sheet",
      "/v1/agenda/bookings/{id}",
      "/v1/agenda/bookings/{id}/cancel",
      "/v1/agenda/bookings/{id}/link",
      "/v1/agenda/bookings/{id}/payment",
      "/v1/agenda/bookings/{id}/payment/undo",
      "/v1/agenda/bookings/{id}/attendance",
      "/v1/agenda/customers",
      "/v1/agenda/customers/sheet",
      "/v1/agenda/customers/{id}",
      "/v1/bookings",
      "/v1/bookings/{id}",
      "/v1/bookings/{id}/cancel",
      "/v1/bookings/{id}/reschedule",
      "/v1/reschedule",
      "/v1/reschedule/answer",
      "/v1/bookings/{id}/travelers",
      "/v1/messages",
      "/v1/watches",
      "/v1/watches/{id}",
      "/v1/jobs/sky-watch",
      "/v1/sky-score",
    ]);
  });

  it("traz os limites que o servidor confere de verdade", async () => {
    const { body } = await request(app).get("/v1/openapi.json");

    const pageSize = body.paths["/v1/nights"].get.parameters.find((p) => p.name === "pageSize");
    expect(pageSize).toMatchObject({ required: false, schema: { maximum: 50, default: 20 } });
    const lat = body.paths["/v1/sky-score"].get.parameters.find((p) => p.name === "lat");
    expect(lat).toMatchObject({ required: true, schema: { minimum: -90, maximum: 90 } });
  });
});
