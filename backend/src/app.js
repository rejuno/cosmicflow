import express from "express";
import cors from "cors";
import { readFileSync } from "node:fs";
import { getMoon } from "./moon.js";
import { translate, SUPPORTED_LANGUAGES } from "./lib/translator.js";
import { fetchWomenAstronauts } from "./lib/wikidata.js";
import { FIRST_APOD, nasaDate, isValidApodDate, fetchApod } from "./lib/nasa.js";
import { fetchStarChart } from "./lib/astronomyApi.js";
import { setWithLimit } from "./lib/cache.js";
import { FIFTEEN_MINUTES, ONE_HOUR, ONE_DAY } from "./lib/time.js";

const app = express();
app.use(cors());
app.use(express.json());
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});


/* --- APOD: imagem astronômica do dia (NASA), com cache por data --- */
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

app.get("/api/apod", async (req, res) => {
  try {
    const { date, lang } = req.query;

    // Validação: data é opcional, mas se vier precisa ser válida
    if (date !== undefined && !isValidApodDate(date)) {
      return res
        .status(400)
        .json({ error: `Data inválida: use AAAA-MM-DD entre ${FIRST_APOD} e hoje` });
    }

    const apod = await getApod(date);
    if (!apod) {
      return res.status(502).json({ error: "Não foi possível buscar a imagem do dia" });
    }

    // Sem idioma, inglês ou idioma desconhecido: devolve o original
    if (!SUPPORTED_LANGUAGES.includes(lang)) {
      return res.json(apod);
    }

    const key = `${apod.date}:${lang}`;
    if (translationCache.has(key)) {
      console.log(`Tradução: cache HIT (${key})`);
      return res.json(translationCache.get(key));
    }

    console.log(`Tradução: cache MISS (${key})`);
    const [title, explanation] = await Promise.all([
      translate(apod.title, lang),
      translate(apod.explanation, lang),
    ]);

    // Tradução falhou? Entrega em inglês, mas NÃO guarda no cache
    if (!title || !explanation) {
      return res.json(apod);
    }

    const translated = { ...apod, title, explanation };
    setWithLimit(translationCache, key, translated);
    res.json(translated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao buscar a imagem do dia" });
  }
});

/* --- LUA: fase calculada (sem API externa) --- */
app.get("/api/moon", (req, res) => {
  res.json(getMoon());
});

/* --- ASTRONAUTA DO DIA: mulheres no espaço (Wikidata), cache de 24h --- */

// Lista reserva, gerada por "npm run update:astronauts" e salva no repositório
const FALLBACK_ASTRONAUTS = JSON.parse(
  readFileSync(new URL("./data/astronauts.json", import.meta.url), "utf8")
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

app.get("/api/astronaut", async (req, res) => {
  const list = await getAstronauts();
  if (!list || list.length === 0) {
    return res.status(502).json({ error: "Não foi possível buscar as astronautas" });
  }

  // Mesma astronauta para todos no mesmo dia; muda sozinha amanhã
  const dayNumber = Math.floor(Date.now() / ONE_DAY);
  res.json(list[dayNumber % list.length]);
});

/* --- CÉU LOCAL: mapa estelar centrado no céu acima do usuário --- */
app.get("/api/sky", async (req, res) => {
  try {
    const lat = Number(req.query.lat);
    const lon = Number(req.query.lon);

    // Validação: precisam ser números e estar dentro do globo
    if (
      !Number.isFinite(lat) || !Number.isFinite(lon) ||
      Math.abs(lat) > 90 || Math.abs(lon) > 180
    ) {
      return res
        .status(400)
        .json({ error: "Latitude (-90 a 90) e longitude (-180 a 180) são obrigatórias" });
    }

    const chart = await fetchStarChart(lat, lon);
    if (!chart) {
      return res.status(502).json({ error: "Não foi possível gerar o mapa do céu" });
    }
    res.json(chart);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao buscar o céu" });
  }
});

export default app;
