import { describe, it, expect, vi, afterEach } from "vitest";
import { fetchCloudCover } from "../../src/lib/openMeteo.js";

// Troca o fetch de verdade por um de mentira que devolve `body` com o status pedido
function fakeFetch(body, status = 200) {
  const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => vi.unstubAllGlobals());

describe("fetchCloudCover (Open-Meteo)", () => {
  it("transforma a resposta em uma lista { time, cloudCover }, com o horário em milissegundos", async () => {
    fakeFetch({ hourly: { time: [1796428800, 1796432400], cloud_cover: [20, 75] } });

    const result = await fetchCloudCover(-22.9, -43.2);

    expect(result).toEqual([
      { time: 1796428800000, cloudCover: 20 },
      { time: 1796432400000, cloudCover: 75 },
    ]);
  });

  it("pede as nuvens por hora, do lugar certo, para 8 dias", async () => {
    const fetchMock = fakeFetch({ hourly: { time: [], cloud_cover: [] } });

    await fetchCloudCover(-22.9, -43.2);

    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.searchParams.get("latitude")).toBe("-22.9");
    expect(url.searchParams.get("longitude")).toBe("-43.2");
    expect(url.searchParams.get("hourly")).toBe("cloud_cover");
    expect(url.searchParams.get("forecast_days")).toBe("8");
  });

  it("devolve null quando a Open-Meteo responde erro", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fakeFetch({ error: true }, 500);

    expect(await fetchCloudCover(0, 0)).toBeNull();
  });

  it("devolve null quando a internet falha", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("sem internet")));

    expect(await fetchCloudCover(0, 0)).toBeNull();
  });
});