/*
 * SERVIÇO DA NOTA DO CÉU
 * Junta os ingredientes (nuvens do MET Norway + noite e Lua do suncalc)
 * e usa a receita (domain/skyScore.ts). Não conhece o Express.
 */
import { fetchCloudCover, type CloudPoint } from "../lib/metNorway.ts";
import { getNight, type Night } from "../lib/night.ts";
import { skyLevel, skyScore } from "../domain/skyScore.ts";
import type { SkyScoreResult } from "../schemas/skyScore.ts";
import { setWithLimit, type CacheEntry } from "../lib/cache.ts";
import { FIVE_MINUTES, ONE_HOUR } from "../lib/time.ts";

// Previsão por lugar, guardada até a hora que o MET pede (ou por 1 hora, se ele não disser).
// Falha também fica guardada, por 5 minutos: não insistimos num serviço que está com problema.
const forecastCache = new Map<string, CacheEntry<CloudPoint[] | null>>(); // "-22.90,-43.20" → { data, expiresAt }
// Buscas em andamento: quem pede o mesmo lugar ao mesmo tempo espera a mesma resposta
const pending = new Map<string, Promise<CloudPoint[] | null>>();

function getForecast(lat: number, lon: number): Promise<CloudPoint[] | null> {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const cached = forecastCache.get(key);
  if (cached && Date.now() < cached.expiresAt) return Promise.resolve(cached.data);

  let search = pending.get(key);
  if (!search) {
    search = searchForecast(key, lat, lon).finally(() => pending.delete(key));
    pending.set(key, search);
  }
  return search;
}

async function searchForecast(key: string, lat: number, lon: number) {
  const forecast = await fetchCloudCover(lat, lon);
  const now = Date.now();
  let expiresAt = now + FIVE_MINUTES;
  if (forecast) {
    const asked = forecast.expiresAt ?? 0;
    expiresAt = asked > now ? asked : now + ONE_HOUR;
  }
  const data = forecast?.points ?? null;
  setWithLimit(forecastCache, key, { data, expiresAt });
  return data;
}

// Nuvens das horas da noite. Mais para a frente a previsão é de 6 em 6 horas, e uma noite
// curta pode não ter nenhum ponto dentro: aí usamos o ponto mais perto do meio da noite.
function nightPoints(forecast: CloudPoint[], night: Night): CloudPoint[] {
  const inside = forecast.filter((h) => h.time >= night.start && h.time <= night.end);
  if (inside.length > 0 || forecast.length === 0) return inside;

  const middle = (night.start + night.end) / 2;
  const closest = forecast.reduce((a, b) =>
    Math.abs(b.time - middle) < Math.abs(a.time - middle) ? b : a,
  );
  // Só vale se estiver a no máximo 3 horas do meio da noite (senão é outro dia)
  return Math.abs(closest.time - middle) <= 3 * 60 * 60 * 1000 ? [closest] : [];
}

// Nota do céu da noite que começa em `date` (AAAA-MM-DD).
// Devolve o resultado, { date, score: null } se ali não escurece, ou null se a previsão falhar.
export async function getSkyScore(
  lat: number,
  lon: number,
  date: string,
): Promise<SkyScoreResult | null> {
  // 2 casas decimais (~1 km): vizinhos dividem a mesma previsão no cache
  lat = Number(lat.toFixed(2));
  lon = Number(lon.toFixed(2));

  const night = getNight(date, lat, lon);
  if (!night) return { date, score: null, reason: "Neste lugar e data o céu não escurece" };

  const forecast = await getForecast(lat, lon);
  if (!forecast) return null;

  // Média das nuvens só nas horas da noite escura
  const nightHours = nightPoints(forecast, night);
  if (nightHours.length === 0) return null;
  const cloudCover = nightHours.reduce((sum, h) => sum + h.cloudCover, 0) / nightHours.length;

  const score = skyScore({
    cloudCover,
    moonIllumination: night.moonIllumination,
    moonUpFraction: night.moonUpFraction,
  });

  return {
    date,
    score,
    level: skyLevel(score), // bom, médio ou fechado
    cloudCover: Math.round(cloudCover), // % de nuvens na noite
    moonIllumination: Math.round(night.moonIllumination * 100), // % da Lua acesa
    moonUpFraction: Math.round(night.moonUpFraction * 100), // % da noite com a Lua no céu
    darkStart: new Date(night.start).toISOString(), // quando escurece (UTC)
    darkEnd: new Date(night.end).toISOString(), // quando clareia (UTC)
  };
}
