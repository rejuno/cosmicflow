import { describe, it, expect, vi, afterEach } from "vitest";
import { fetchCloudCover } from "../../src/lib/metNorway.js";

// Troca o fetch de verdade por um de mentira que devolve `body` com o status pedido
function fakeFetch(body, status = 200, headers = {}) {
  const fetchMock = vi
    .fn()
    .mockResolvedValue(new Response(JSON.stringify(body), { status, headers }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

// Pedaço de uma resposta real do MET, só com o que usamos
const MET_RESPONSE = {
  properties: {
    timeseries: [
      {
        time: "2026-12-05T21:00:00Z",
        data: { instant: { details: { cloud_area_fraction: 100 } } },
      },
      {
        time: "2026-12-05T22:00:00Z",
        data: { instant: { details: { cloud_area_fraction: 37.5 } } },
      },
    ],
  },
};

afterEach(() => vi.unstubAllGlobals());

describe("fetchCloudCover (MET Norway)", () => {
  it("transforma a resposta em uma lista { time, cloudCover }, com o horário em milissegundos", async () => {
    fakeFetch(MET_RESPONSE);

    const result = await fetchCloudCover(-22.9, -43.2);

    expect(result.points).toEqual([
      { time: Date.UTC(2026, 11, 5, 21), cloudCover: 100 },
      { time: Date.UTC(2026, 11, 5, 22), cloudCover: 37.5 },
    ]);
  });

  it("pede o lugar certo e se identifica com o crachá (User-Agent)", async () => {
    const fetchMock = fakeFetch(MET_RESPONSE);

    await fetchCloudCover(-22.9, -43.2);

    const [url, options] = fetchMock.mock.calls[0];
    const params = new URL(url).searchParams;
    expect(params.get("lat")).toBe("-22.9000");
    expect(params.get("lon")).toBe("-43.2000");
    expect(options.headers["User-Agent"]).toMatch(/^CosmicFlow\/1\.0 https:\/\//);
  });

  it("lê até quando o MET pede para não buscar de novo (Expires)", async () => {
    fakeFetch(MET_RESPONSE, 200, { Expires: "Sat, 05 Dec 2026 21:34:17 GMT" });

    const result = await fetchCloudCover(-22.9, -43.2);

    expect(result.expiresAt).toBe(Date.UTC(2026, 11, 5, 21, 34, 17));
  });

  it.each([{}, { Expires: "0" }])("sem um Expires que faça sentido: %o", async (headers) => {
    fakeFetch(MET_RESPONSE, 200, headers);

    const { expiresAt } = await fetchCloudCover(-22.9, -43.2);

    // "0" é um jeito comum de dizer "já venceu"
    expect(expiresAt === null || expiresAt < Date.now()).toBe(true);
  });

  it("devolve null quando o MET responde erro", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fakeFetch({ error: true }, 403);

    expect(await fetchCloudCover(0, 0)).toBeNull();
  });

  it("devolve null quando a internet falha", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("sem internet")));

    expect(await fetchCloudCover(0, 0)).toBeNull();
  });
});
