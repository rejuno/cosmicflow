/*
 * SERVIÇO DA NOTA DO CÉU
 * Junta os ingredientes (nuvens da Open-Meteo + noite e Lua do suncalc)
 * e usa a receita (domain/skyScore.js). Não conhece o Express.
 */
import { fetchCloudCover } from "../lib/openMeteo.js";
import { getNight } from "../lib/night.js";
import { skyScore } from "../domain/skyScore.js";
import { setWithLimit } from "../lib/cache.js";
import { ONE_HOUR } from "../lib/time.js";

// Previsão por lugar, guardada por 1 hora (a Open-Meteo atualiza mais ou menos de hora em hora)
const forecastCache = new Map(); // "-22.90,-43.20" → { data, expiresAt }

async function getForecast(lat, lon) {
  const key = `${lat.toFixed(2)},${lon.toFixed(2)}`;
  const cached = forecastCache.get(key);
  if (cached && Date.now() < cached.expiresAt) return cached.data;

  const data = await fetchCloudCover(lat, lon);
  if (data) setWithLimit(forecastCache, key, { data, expiresAt: Date.now() + ONE_HOUR });
  return data;
}

// Nota do céu da noite que começa em `date` (AAAA-MM-DD).
// Devolve o resultado, { date, score: null } se ali não escurece, ou null se a previsão falhar.
export async function getSkyScore(lat, lon, date) {
  // 2 casas decimais (~1 km): vizinhos dividem a mesma previsão no cache
  lat = Number(lat.toFixed(2));
  lon = Number(lon.toFixed(2));

  const night = getNight(date, lat, lon);
  if (!night) return { date, score: null, reason: "Neste lugar e data o céu não escurece" };

  const forecast = await getForecast(lat, lon);
  if (!forecast) return null;

  // Média das nuvens só nas horas da noite escura
  const nightHours = forecast.filter((h) => h.time >= night.start && h.time <= night.end);
  if (nightHours.length === 0) return null;
  const cloudCover = nightHours.reduce((sum, h) => sum + h.cloudCover, 0) / nightHours.length;

  return {
    date,
    score: skyScore({
      cloudCover,
      moonIllumination: night.moonIllumination,
      moonUpFraction: night.moonUpFraction,
    }),
    cloudCover: Math.round(cloudCover), // % de nuvens na noite
    moonIllumination: Math.round(night.moonIllumination * 100), // % da Lua acesa
    moonUpFraction: Math.round(night.moonUpFraction * 100), // % da noite com a Lua no céu
    darkStart: new Date(night.start).toISOString(), // quando escurece (UTC)
    darkEnd: new Date(night.end).toISOString(), // quando clareia (UTC)
  };
}