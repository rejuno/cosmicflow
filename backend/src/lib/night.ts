/*
 * A NOITE DE UM LUGAR (cálculo astronômico com o suncalc, sem internet)
 * Para uma data e um lugar: quando fica escuro de verdade, quando clareia,
 * quanto da Lua está acesa e por quanto tempo ela fica no céu nesse período.
 */
import { getTimes, getMoonPosition, getMoonIllumination } from "suncalc";

const HOUR = 60 * 60 * 1000;
const STEP = 10 * 60 * 1000; // confere a Lua a cada 10 minutos

// O suncalc devolve null ou "data inválida" quando o Sol não chega naquela altura
const isTime = (d: unknown): d is Date => d instanceof Date && !Number.isNaN(d.getTime());

// Meio-dia "do lugar" em UTC: cada 15° de longitude = 1 hora de diferença do relógio
function localNoon(date: string, lon: number): Date {
  return new Date(Date.parse(`${date}T12:00:00Z`) - (lon / 15) * HOUR);
}

interface DarkWindow {
  start: number; // milissegundos (UTC)
  end: number;
}

export interface Night extends DarkWindow {
  moonIllumination: number; // de 0 a 1
  moonUpFraction: number; // de 0 a 1
}

// Escuridão total (Sol 18° abaixo do horizonte); se ela não chega (verão perto dos polos),
// aceita a escuridão "náutica" (Sol 12° abaixo). Sem nenhuma das duas, não há noite.
function darkWindow(date: string, lat: number, lon: number): DarkWindow | null {
  const today = getTimes(localNoon(date, lon), lat, lon);
  const tomorrow = getTimes(new Date(localNoon(date, lon).getTime() + 24 * HOUR), lat, lon);

  const options = [
    [today.night, tomorrow.nightEnd],
    [today.nauticalDusk, tomorrow.nauticalDawn],
  ] as const;
  for (const [start, end] of options) {
    if (isTime(start) && isTime(end) && start < end) {
      return { start: start.getTime(), end: end.getTime() };
    }
  }
  return null;
}

// A noite que começa na data (AAAA-MM-DD, no horário do lugar).
// Devolve { start, end, moonIllumination, moonUpFraction } ou null se não escurece.
export function getNight(date: string, lat: number, lon: number): Night | null {
  const dark = darkWindow(date, lat, lon);
  if (!dark) return null;

  // Fração da noite com a Lua acima do horizonte
  let samples = 0;
  let moonUp = 0;
  for (let t = dark.start; t <= dark.end; t += STEP) {
    samples++;
    if (getMoonPosition(new Date(t), lat, lon).altitude > 0) moonUp++;
  }

  const middle = new Date((dark.start + dark.end) / 2);
  return {
    ...dark,
    moonIllumination: getMoonIllumination(middle).fraction,
    moonUpFraction: moonUp / samples,
  };
}

// A data no lugar pedido, não no servidor: cada 15° de longitude = 1 hora de fuso
function localDate(lon: number, now: number, daysAhead: number): string {
  return new Date(now + (lon / 15) * HOUR + daysAhead * 24 * HOUR).toISOString().slice(0, 10);
}

// Até onde a previsão do tempo alcança, a partir de hoje
export const FORECAST_DAYS = 7;

// A primeira e a última noite com previsão. De madrugada, a primeira ainda é a de ontem:
// ela só acaba quando clareia.
export function forecastNights(
  lat: number,
  lon: number,
  now: number,
): { first: string; last: string } {
  const yesterday = localDate(lon, now, -1);
  const ongoing = getNight(yesterday, lat, lon);
  return {
    first: ongoing && now < ongoing.end ? yesterday : localDate(lon, now, 0),
    last: localDate(lon, now, FORECAST_DAYS),
  };
}
