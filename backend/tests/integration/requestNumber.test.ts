import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import express from "express";
import request from "supertest";
import app from "../../src/app.js";
import { log, outsideRequest } from "../../src/lib/log.js";
import { errorHandler } from "../../src/middlewares/errors.js";
import { requestNumber } from "../../src/middlewares/requestNumber.js";

const NUMBER = /^[0-9a-f]{12}$/;

let info: ReturnType<typeof vi.spyOn>;
let error: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  info = vi.spyOn(console, "log").mockImplementation(() => {});
  error = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => vi.restoreAllMocks());

// A linha do pedido é escrita quando a conexão termina, logo depois da resposta
const lastLine = () => vi.waitFor(() => String(info.mock.calls.at(-1)![0]));

describe("número do pedido", () => {
  it("volta na resposta, é diferente a cada pedido e aparece no registro", async () => {
    const first = await request(app).get("/v1/openapi.json");
    const id = first.headers["x-request-id"];
    expect(id).toMatch(NUMBER);
    expect(await lastLine()).toMatch(new RegExp(`^\\[${id}\\] GET /v1/openapi.json 200 \\d+ ms$`));

    const second = await request(app).get("/v1/openapi.json");
    expect(second.headers["x-request-id"]).not.toBe(id);
  });

  it("ignora o número que vem de fora", async () => {
    const res = await request(app).get("/health").set("X-Request-Id", "inventado");

    expect(res.headers["x-request-id"]).toMatch(NUMBER);
  });

  it("um pedido recusado também tem número, e o site consegue ler", async () => {
    const res = await request(app)
      .post("/v1/auth/sign-in")
      .set("Content-Type", "application/json")
      .send("{ isso não é json");

    expect(res.status).toBe(400);
    expect(res.headers["x-request-id"]).toMatch(NUMBER);
    expect(res.headers["access-control-expose-headers"]).toBe("X-Request-Id");
  });

  it("não registra o que vem depois do ?, onde pode estar a localização", async () => {
    await request(app).get("/nao-existe?lat=-14.13&email=ana@exemplo.com");

    expect(await lastLine()).toContain("GET /nao-existe 404");
    expect(JSON.stringify(info.mock.calls)).not.toMatch(/14\.13|ana@/);
  });

  it("não registra o /health quando está tudo bem", async () => {
    await request(app).get("/health");
    await request(app).get("/nao-existe");

    expect(await lastLine()).toContain("/nao-existe");
    expect(JSON.stringify(info.mock.calls)).not.toContain("/health");
  });

  it("um erro nosso sai no registro com o mesmo número da resposta", async () => {
    const broken = express();
    broken.use(requestNumber, express.json());
    broken.post("/", async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
      throw new Error("detalhe interno");
    });
    broken.use(errorHandler);

    const answers = await Promise.all([1, 2, 3].map((n) => request(broken).post("/").send({ n })));

    const lines = error.mock.calls.map(([message]) => message);
    const expected = answers.map((res) => `[${res.headers["x-request-id"]}] Erro interno:`);
    expect(lines.toSorted()).toEqual(expected.toSorted());
    for (const res of answers) {
      expect(res.status).toBe(500);
      expect(res.text).not.toContain("detalhe interno");
    }
  });

  it("o que continua depois do pedido não leva o número dele", async () => {
    const mini = express();
    mini.use(requestNumber);
    mini.get("/", (_req, res) => {
      outsideRequest(() => log.error("carteiro"));
      res.json({});
    });
    await request(mini).get("/");

    expect(error).toHaveBeenCalledWith("carteiro");
  });

  it("anota quando a pessoa desiste antes da resposta", async () => {
    const slow = express();
    slow.use(requestNumber);
    slow.get("/", () => {}); // nunca responde
    await request(slow)
      .get("/")
      .timeout(50)
      .catch(() => {});

    expect(await lastLine()).toContain("GET / interrompido");
  });
});
