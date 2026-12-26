/*
 * CAMADA DE SERVIÇOS: o único lugar do front que conhece o backend.
 * Os componentes chamam getApod(), getMoon()... e não sabem de URL, fetch nem status HTTP.
 */
import type {
  Apod,
  Astronaut,
  Language,
  MoonPhase,
  Night,
  SkyChart,
  SkyScore,
  Tour,
} from "./types";

const BASE_URL = import.meta.env.VITE_BACKEND_URL;

// Erro com o status HTTP, para quem chamou poder decidir a mensagem (400, 502...)
export class ApiError extends Error {
  status: number;
  code?: string; // o número do pedido no registro do servidor

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

// Só quando o problema é do servidor. Nos outros casos, a mensagem já diz o que fazer
export const errorCode = ({ status, headers }: Response) =>
  (status >= 500 && headers.get("X-Request-Id")) || undefined;

// Faz o GET, confere o status e devolve o JSON já com o tipo certo
async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`);
  if (!response.ok) {
    throw new ApiError(
      response.status,
      `Backend respondeu ${response.status} em ${path}`,
      errorCode(response),
    );
  }
  return (await response.json()) as T;
}

// APOD de hoje (sem date) ou de uma data AAAA-MM-DD, no idioma pedido
export function getApod(lang: Language, date?: string): Promise<Apod> {
  const params = new URLSearchParams({ lang });
  if (date) params.set("date", date);
  return getJson<Apod>(`/api/apod?${params}`);
}

export function getMoon(): Promise<MoonPhase> {
  return getJson<MoonPhase>("/api/moon");
}

export function getAstronaut(): Promise<Astronaut> {
  return getJson<Astronaut>("/api/astronaut");
}

export function getSkyChart(lat: number, lon: number): Promise<SkyChart> {
  const params = new URLSearchParams({ lat: String(lat), lon: String(lon) });
  return getJson<SkyChart>(`/api/sky?${params}`);
}

/* TRILHA CELESTE */

// A nota de uma noite. Sem date, vale a noite de hoje no lugar pedido
export function getSkyScore(lat: number, lon: number, date?: string): Promise<SkyScore> {
  const params = new URLSearchParams({ lat: String(lat), lon: String(lon) });
  if (date) params.set("date", date);
  return getJson<SkyScore>(`/v1/sky-score?${params}`);
}

export async function getTours(): Promise<Tour[]> {
  return (await getJson<{ data: Tour[] }>("/v1/tours")).data;
}

// As próximas noites, da mais perto para a mais longe
export async function getNextNights(): Promise<Night[]> {
  return (await getJson<{ data: Night[] }>("/v1/nights?pageSize=50")).data;
}
