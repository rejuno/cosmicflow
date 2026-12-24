/*
 * SERVIÇO DA ASTRONAUTA DO DIA
 * Regras: cache de 24h, lista reserva e a mesma astronauta para todos no mesmo dia.
 */
import { readFileSync } from "node:fs";
import { fetchWomenAstronauts } from "../lib/wikidata.js";
import { FIFTEEN_MINUTES, ONE_DAY } from "../lib/time.js";

// Lista reserva, gerada por "npm run update:astronauts" e salva no repositório
const FALLBACK_ASTRONAUTS = JSON.parse(
  readFileSync(new URL("../data/astronauts.json", import.meta.url), "utf8"),
);

const astronautCache = { list: null, expiresAt: 0 };

// Devolve a lista: do cache, do Wikidata ou, em último caso, do arquivo reserva
async function getAstronauts() {
  if (astronautCache.list && Date.now() < astronautCache.expiresAt) {
    console.log("Astronautas: cache HIT");
    return astronautCache.list;
  }

  console.log("Astronautas: cache MISS, buscando no Wikidata");
  try {
    astronautCache.list = await fetchWomenAstronauts();
    astronautCache.expiresAt = Date.now() + ONE_DAY;
  } catch (err) {
    console.error("Astronautas:", err.message);
    // Nunca deu certo desde que o servidor ligou? Usa o arquivo reserva
    if (!astronautCache.list) {
      console.log("Astronautas: usando a lista reserva do arquivo");
      astronautCache.list = FALLBACK_ASTRONAUTS;
    }
    // Tenta o Wikidata de novo daqui a 15 minutos
    astronautCache.expiresAt = Date.now() + FIFTEEN_MINUTES;
  }

  return astronautCache.list;
}

// Mesma astronauta para todos no mesmo dia; muda sozinha amanhã. null se não houver lista
export async function getAstronautOfTheDay() {
  const list = await getAstronauts();
  if (!list || list.length === 0) return null;

  const dayNumber = Math.floor(Date.now() / ONE_DAY);
  return list[dayNumber % list.length];
}
