/*
 * SERVIÇO DO APOD
 * Regras: cache por data, plano B (ontem) e tradução com cache.
 * Não conhece o Express: recebe dados simples e devolve dados ou null.
 */
import { fetchApod, nasaDate } from "../lib/nasa.js";
import { translate, SUPPORTED_LANGUAGES } from "../lib/translator.js";
import { setWithLimit } from "../lib/cache.js";
import { FIFTEEN_MINUTES, ONE_HOUR } from "../lib/time.js";

const apodCache = new Map();        // "today" ou "2025-06-01" → { data, expiresAt }
const translationCache = new Map(); // "2025-06-01:pt" → APOD traduzido

// Devolve o APOD em inglês de uma data (ou de hoje, se date não vier). null se falhar.
async function getApod(date) {
  const key = date ?? "today";
  const cached = apodCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    console.log(`APOD: cache HIT (${key})`);
    return cached.data;
  }

  console.log(`APOD: cache MISS (${key}), buscando na NASA`);
  let json;
  let ttl;

  if (date) {
    // Dia escolhido no calendário: a imagem daquele dia nunca muda
    json = await fetchApod(date);
    ttl = Infinity;
  } else {
    // Hoje: tenta hoje; se falhar, ontem (plano B)
    json = await fetchApod(nasaDate(0));
    ttl = ONE_HOUR;
    if (!json) {
      console.log("APOD: hoje falhou, usando ontem");
      json = await fetchApod(nasaDate(1));
      ttl = FIFTEEN_MINUTES;
    }
  }

  if (!json) return null;

  const apod = {
    date: json.date,
    title: json.title,
    explanation: json.explanation,
    url: json.url,
    media_type: json.media_type,
  };

  setWithLimit(apodCache, key, { data: apod, expiresAt: Date.now() + ttl });
  return apod;
}

// Devolve o APOD no idioma pedido (ou em inglês, se não der para traduzir). null se falhar.
export async function getApodInLanguage(date, lang) {
  const apod = await getApod(date);
  if (!apod) return null;

  // Sem idioma, inglês ou idioma desconhecido: devolve o original
  if (!SUPPORTED_LANGUAGES.includes(lang)) {
    return apod;
  }

  const key = `${apod.date}:${lang}`;
  if (translationCache.has(key)) {
    console.log(`Tradução: cache HIT (${key})`);
    return translationCache.get(key);
  }

  console.log(`Tradução: cache MISS (${key})`);
  const [title, explanation] = await Promise.all([
    translate(apod.title, lang),
    translate(apod.explanation, lang),
  ]);

  // Tradução falhou? Entrega em inglês, mas NÃO guarda no cache
  if (!title || !explanation) {
    return apod;
  }

  const translated = { ...apod, title, explanation };
  setWithLimit(translationCache, key, translated);
  return translated;
}
