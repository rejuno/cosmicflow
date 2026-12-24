import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Express } from "express";
import type { AddressInfo } from "node:net";
import { seed } from "../../prisma/seed.ts";
import { nightList, tourList, tourSchema } from "../../src/schemas/catalog.ts";
import { clearDb, db, TEST_DATABASE_URL } from "./testDb.ts";

// Do pedido até o banco, tudo de verdade. Só a previsão do tempo é de mentira.
// O servidor escolhe o banco no primeiro pedido: precisa ser o de testes
vi.stubEnv("DATABASE_URL", TEST_DATABASE_URL);
const { default: app } = await import("../../src/app.ts");
const { getDb } = await import("../../src/lib/db.ts");

const NOW = new Date("2027-01-15T12:00:00-03:00"); // sexta, meio-dia em Brasília
const met = vi.fn<typeof fetch>(); // faz o papel do serviço de previsão
const realFetch = fetch;

// Liga o servidor em uma porta livre, faz um pedido e desliga
async function get(path: string, server: Express = app) {
  const listener = server.listen(0);
  try {
    const { port } = listener.address() as AddressInfo;
    const res = await realFetch(`http://127.0.0.1:${port}${path}`);
    const text = await res.text();
    return { status: res.status, text, body: JSON.parse(text) as unknown };
  } finally {
    listener.close();
  }
}

function clearSky(): Response {
  const timeseries = Array.from({ length: 9 * 24 }, (_, hour) => ({
    time: new Date(NOW.getTime() + hour * 60 * 60 * 1000).toISOString(),
    data: { instant: { details: { cloud_area_fraction: 0 } } },
  }));
  return new Response(JSON.stringify({ properties: { timeseries } }));
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  met.mockReset().mockImplementation(async () => clearSky());
  vi.stubGlobal("fetch", met);
  await clearDb();
  await seed(db, NOW);
});
afterEach(() => vi.useRealTimers());
afterAll(async () => {
  await getDb().$disconnect();
  await db.$disconnect();
});

const getNights = async (query = "") => {
  const res = await get(`/v1/nights${query}`);
  expect(res.status).toBe(200);
  return nightList.parse(res.body); // a resposta segue o que a documentação promete
};

describe("GET /v1/tours", () => {
  it("lista os três passeios, com o lugar", async () => {
    const res = await get("/v1/tours");

    const { data } = tourList.parse(res.body);
    expect(data.map((t) => t.slug)).toEqual(["astrofoto", "familia", "observacao"]);
    expect(data[2]).toMatchObject({ priceCents: 18000, place: { latitude: -14.1325 } });
  });

  it("mostra um passeio pelo nome, e 404 para um que não existe", async () => {
    const found = await get("/v1/tours/observacao");
    const missing = await get("/v1/tours/nao-existe");

    expect(tourSchema.parse(found.body).name).toBe("Observação guiada no cerrado");
    expect(missing.status).toBe(404);
  });
});

describe("GET /v1/nights", () => {
  it("20 noites em 3 lugares: só 3 pedidos ao serviço de previsão", async () => {
    const { data } = await getNights();

    expect(data.length).toBe(20);
    expect(data[0]?.sky.status).toBe("available");
    expect(met.mock.calls.length).toBeLessThanOrEqual(3);
  });

  it("previsão fora do ar: todas as noites continuam na lista", async () => {
    vi.resetModules();
    vi.spyOn(console, "error").mockImplementation(() => {});
    met.mockReset().mockRejectedValue(new Error("sem internet"));
    const fresh = await import("../../src/app.ts"); // sem nada guardado no cache

    const res = await get("/v1/nights?to=2027-01-20", fresh.default);
    await (await import("../../src/lib/db.ts")).getDb().$disconnect();

    const { data, total } = nightList.parse(res.body);
    expect(data.length).toBe(total);
    expect(total).toBeGreaterThan(0);
    expect(data.every((n) => n.sky.status === "unavailable")).toBe(true);
  });

  it("nunca mostra e-mail nem telefone da equipe", async () => {
    const res = await get("/v1/nights");

    expect(res.text).toContain("Caio Reis");
    expect(res.text).not.toMatch(/@|99999|email|phone/);
  });

  it("deixa de fora a noite cancelada e a que já começou", async () => {
    const [first, second] = (await getNights()).data;
    await db.night.update({ where: { id: second?.id ?? "" }, data: { status: "cancelled" } });
    vi.setSystemTime(new Date(first?.startsAt ?? "")); // a primeira começa agora

    const ids = (await getNights()).data.map((n) => n.id);

    expect(ids).not.toContain(first?.id);
    expect(ids).not.toContain(second?.id);
  });

  it("filtra por passeio e por data, incluindo os dois extremos", async () => {
    const { data } = await getNights("?tour=observacao&from=2027-01-16&to=2027-01-21");

    expect(data.map((n) => n.date)).toEqual(["2027-01-16", "2027-01-21"]);
    expect(data.every((n) => n.tour.slug === "observacao")).toBe(true);
  });

  it("passeio que não existe: lista vazia", async () => {
    expect(await getNights("?tour=nao-existe")).toMatchObject({ data: [], total: 0 });
  });

  it("as páginas juntas dão todas as noites, em ordem e sem repetir", async () => {
    const { total } = await getNights();
    const all = [];
    for (let page = 1; (page - 1) * 7 < total; page++) {
      all.push(...(await getNights(`?pageSize=7&page=${page}`)).data);
    }

    expect(new Set(all.map((n) => n.id)).size).toBe(total);
    expect(all.map((n) => n.startsAt)).toEqual(all.map((n) => n.startsAt).sort());
    expect((await getNights("?page=1000")).data).toEqual([]);
  });
});
