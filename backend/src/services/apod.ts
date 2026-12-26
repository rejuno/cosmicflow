/*
 * SERVIÇO DO APOD
 * Regras: cache por data, plano B (ontem), stale-if-error + APOD reserva, tradução com cache.
 * Não conhece o Express: recebe dados simples e devolve dados ou null.
 */
import { readFileSync } from "node:fs";
import { fetchApod, nasaDate, type Apod } from "../lib/nasa.ts";
import { translate, SUPPORTED_LANGUAGES } from "../lib/translator.ts";
import { setWithLimit, type CacheEntry } from "../lib/cache.ts";
import { FIVE_MINUTES, FIFTEEN_MINUTES, ONE_HOUR } from "../lib/time.ts";
import { log } from "../lib/log.ts";

// APOD reserva, salvo no repositório: usado só se a NASA falhar e o servidor
// ainda não tiver nenhum APOD bom na memória (ex.: o Render acabou de acordar)
const FALLBACK_APOD = JSON.parse(
  readFileSync(new URL("../data/apod-fallback.json", import.meta.url), "utf8"),
) as Apod;

const apodCache = new Map<string, CacheEntry<Apod>>(); // "today" ou "2025-06-01" → { data, expiresAt }
const translationCache = new Map<string, Apod>(); // "2025-06-01:pt" → APOD traduzido

// Devolve o APOD em inglês de uma data (ou de hoje, se date não vier). null se falhar.
async function getApod(date?: string): Promise<Apod | null> {
  const key = date ?? "today";
  const cached = apodCache.get(key);
  if (cached && Date.now() < cached.expiresAt) {
    log.info(`APOD: cache HIT (${key})`);
    return cached.data;
  }

  log.info(`APOD: cache MISS (${key}), buscando na NASA`);
  let json: Apod | null;
  let ttl: number;

  if (date) {
    // Dia escolhido no calendário: a imagem daquele dia nunca muda
    json = await fetchApod(date);
    ttl = Infinity;
  } else {
    // Hoje: tenta hoje; se falhar, ontem (plano B)
    json = await fetchApod(nasaDate(0));
    ttl = ONE_HOUR;
    if (!json) {
      log.info("APOD: hoje falhou, usando ontem");
      json = await fetchApod(nasaDate(1));
      ttl = FIFTEEN_MINUTES;
    }
  }

  if (!json) {
    // Dia escolhido no calendário: sem plano B (o front mostra "Tentar de novo")
    if (date) return null;

    // Hoje: stale-if-error. Melhor o último APOD bom (mesmo vencido) do que nada;
    // se não houver nenhum, o reserva. Tenta a NASA de novo em 5 minutos.
    const stale = cached?.data ?? FALLBACK_APOD;
    log.info(
      cached
        ? "APOD: NASA falhou, servindo o último APOD bom"
        : "APOD: NASA falhou, usando o reserva",
    );
    setWithLimit(apodCache, key, { data: stale, expiresAt: Date.now() + FIVE_MINUTES });
    return stale;
  }

  const apod: Apod = {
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
export async function getApodInLanguage(
  date: string | undefined,
  lang: string,
): Promise<Apod | null> {
  const apod = await getApod(date);
  if (!apod) return null;

  // Sem idioma, inglês ou idioma desconhecido: devolve o original
  if (!SUPPORTED_LANGUAGES.includes(lang)) {
    return apod;
  }

  const key = `${apod.date}:${lang}`;
  const cached = translationCache.get(key);
  if (cached) {
    log.info(`Tradução: cache HIT (${key})`);
    return cached;
  }

  log.info(`Tradução: cache MISS (${key})`);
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
