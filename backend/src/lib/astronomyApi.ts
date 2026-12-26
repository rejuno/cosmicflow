/*
 * CLIENTE DA ASTRONOMYAPI (mapa estelar)
 * Só sabe montar o pedido e falar com a API: a validação fica na rota.
 */

import { localSiderealTime } from "./astronomy.ts";
import { log } from "./log.ts";

export interface StarChart {
  imageUrl: string | null;
}

// Só a parte da resposta que usamos; tudo opcional, porque a API pode mudar
interface StarChartResponse {
  data?: { imageUrl?: string };
}

// Mapa centrado no céu acima de (lat, lon) agora. Devolve { imageUrl } ou null se falhar
export async function fetchStarChart(lat: number, lon: number): Promise<StarChart | null> {
  const response = await fetch("https://api.astronomyapi.com/api/v2/studio/star-chart", {
    method: "POST",
    headers: {
      Authorization: process.env.ASTRONOMY_API_KEY ?? "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      style: "default",
      observer: {
        latitude: lat,
        longitude: lon,
        date: new Date().toISOString().split("T")[0],
      },
      view: {
        type: "area",
        parameters: {
          position: {
            equatorial: {
              rightAscension: Number(localSiderealTime(lon).toFixed(2)),
              declination: lat,
            },
          },
        },
      },
    }),
  });

  if (!response.ok) {
    log.error("AstronomyAPI respondeu com status", response.status);
    return null;
  }

  const data = (await response.json()) as StarChartResponse | null;
  return { imageUrl: data?.data?.imageUrl ?? null };
}
