/*
 * SERVIÇO DA ASTRONAUTA DO DIA
 * Regras: cache de 24h, lista reserva e a mesma astronauta para todos no mesmo dia.
 */
import { readFileSync } from "node:fs";
import { fetchWomenAstronauts, type Astronaut } from "../lib/wikidata.ts";
import { errorMessage } from "../lib/errors.ts";
import { FIFTEEN_MINUTES, ONE_DAY } from "../lib/time.ts";
import { log } from "../lib/log.ts";

// Lista reserva, gerada por "npm run update:astronauts" e salva no repositório
const FALLBACK_ASTRONAUTS = JSON.parse(
  readFileSync(new URL("../data/astronauts.json", import.meta.url), "utf8"),
) as Astronaut[];

const astronautCache: { list: Astronaut[] | null; expiresAt: number } = {
  list: null,
  expiresAt: 0,
};

// Devolve a lista: do cache, do Wikidata ou, em último caso, do arquivo reserva
async function getAstronauts(): Promise<Astronaut[]> {
  if (astronautCache.list && Date.now() < astronautCache.expiresAt) {
    log.info("Astronautas: cache HIT");
    return astronautCache.list;
  }

  log.info("Astronautas: cache MISS, buscando no Wikidata");
  try {
    astronautCache.list = await fetchWomenAstronauts();
    astronautCache.expiresAt = Date.now() + ONE_DAY;
  } catch (err) {
    log.error("Astronautas:", errorMessage(err));
    // Nunca deu certo desde que o servidor ligou? Usa o arquivo reserva
    if (!astronautCache.list) {
      log.info("Astronautas: usando a lista reserva do arquivo");
      astronautCache.list = FALLBACK_ASTRONAUTS;
    }
    // Tenta o Wikidata de novo daqui a 15 minutos
    astronautCache.expiresAt = Date.now() + FIFTEEN_MINUTES;
  }

  return astronautCache.list;
}

// Mesma astronauta para todos no mesmo dia; muda sozinha amanhã. null se não houver lista
export async function getAstronautOfTheDay(): Promise<Astronaut | null> {
  const list = await getAstronauts();
  const dayNumber = Math.floor(Date.now() / ONE_DAY);
  return list[dayNumber % list.length] ?? null;
}
