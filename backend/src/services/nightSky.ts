/*
 * A NOTA DE UMA NOITE MARCADA. A previsão é um extra: se ela falhar ou demorar, a resposta sai
 * do mesmo jeito, dizendo que não há nota.
 */
import { errorMessage } from "../lib/errors.ts";
import { forecastNights } from "../lib/night.ts";
import type { NightSky } from "../schemas/catalog.ts";
import { getSkyScore } from "./skyScore.ts";
import { log } from "../lib/log.ts";

// Quanto o pedido espera pela previsão. A busca continua e fica guardada para o próximo pedido
const SKY_WAIT_MS = 3000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timer: NodeJS.Timeout;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

export async function getNightSky(lat: number, lon: number, date: string): Promise<NightSky> {
  if (date > forecastNights(lat, lon, Date.now()).last) return { status: "too_early" };
  try {
    const sky = await withTimeout(getSkyScore(lat, lon, date), SKY_WAIT_MS);
    if (!sky || sky.score === null) return { status: "unavailable" };
    return { status: "available", score: sky.score, level: sky.level };
  } catch (err) {
    log.error(`Falha ao calcular a nota do céu: ${errorMessage(err)}`);
    return { status: "unavailable" };
  }
}
