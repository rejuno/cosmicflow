/*
 * CLIENTE DO MET NORWAY (Instituto de Meteorologia da Noruega): previsão grátis, sem chave.
 * Trocamos a Open-Meteo por ele porque a Open-Meteo bloqueava (429) o endereço
 * compartilhado do Render. O MET identifica o app pelo User-Agent (o "crachá"), não pelo IP.
 * Termos de uso: https://api.met.no/doc/TermsOfService
 */
import { errorMessage } from "./errors.ts";
import { log } from "./log.ts";

const FORECAST_API = "https://api.met.no/weatherapi/locationforecast/2.0/compact";
const TIMEOUT_MS = 15000;
// Crachá exigido pelo MET: nome do app + um contato
const USER_AGENT = "CosmicFlow/1.0 https://cosmicflow-eta.vercel.app";

export interface CloudPoint {
  time: number; // milissegundos (UTC)
  cloudCover: number; // % de nuvens
}

export interface Forecast {
  points: CloudPoint[];
  expiresAt: number | null; // até quando o MET pede para não buscar de novo
}

// Só a parte da resposta que usamos
interface ForecastResponse {
  properties: {
    timeseries: {
      time: string;
      data: { instant: { details: { cloud_area_fraction: number } } };
    }[];
  };
}

// Nuvens (%) dos próximos ~9 dias: hora a hora nos primeiros ~2,5 dias, depois de 6 em 6 horas.
// Devolve null se falhar.
export async function fetchCloudCover(lat: number, lon: number): Promise<Forecast | null> {
  // O MET pede no máximo 4 casas decimais
  const params = new URLSearchParams({ lat: lat.toFixed(4), lon: lon.toFixed(4) });

  try {
    const response = await fetch(`${FORECAST_API}?${params}`, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) {
      log.error(`MET Norway respondeu ${response.status}`);
      return null;
    }

    const { properties } = (await response.json()) as ForecastResponse;
    const expiresAt = Date.parse(response.headers.get("Expires") ?? "");
    return {
      points: properties.timeseries.map((point) => ({
        time: Date.parse(point.time),
        cloudCover: point.data.instant.details.cloud_area_fraction,
      })),
      expiresAt: Number.isNaN(expiresAt) ? null : expiresAt,
    };
  } catch (err) {
    log.error(`Falha ao buscar a previsão no MET Norway: ${errorMessage(err)}`);
    return null;
  }
}
