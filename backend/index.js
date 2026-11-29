import express from "express";
import fetch from "node-fetch";
import cors from "cors";
import dotenv from "dotenv";
import { translate, SUPPORTED_LANGUAGES } from "./translator.js";
import { getMoon } from "./moon.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});


/* --- APOD: imagem astronômica do dia (NASA), com cache e fallback --- */
const ONE_HOUR = 60 * 60 * 1000; // em milissegundos
const ONE_DAY = 24 * ONE_HOUR;
const apodCache = { data: null, expiresAt: 0 };

// Data no fuso da NASA (horário de Nova York), no formato AAAA-MM-DD
function nasaDate(daysAgo = 0) {
  const d = new Date(Date.now() - daysAgo * ONE_DAY);
  return d.toLocaleDateString("en-CA", { timeZone: "America/New_York" });
}

// Busca o APOD de uma data. Devolve os dados ou null se falhar
async function fetchApod(date) {
  const response = await fetch(
    `https://api.nasa.gov/planetary/apod?api_key=${process.env.NASA_API_KEY}&date=${date}`
  );
  if (!response.ok) {
    console.error(`NASA respondeu ${response.status} para ${date}`);
    return null;
  }
  return response.json();
}

// Devolve o APOD em inglês: do cache ou da NASA (com plano B). null se falhar.
async function getApod() {
  if (apodCache.data && Date.now() < apodCache.expiresAt) {
    console.log("APOD: cache HIT");
    return apodCache.data;
  }

  console.log("APOD: cache MISS, buscando na NASA");
  let json = await fetchApod(nasaDate(0));
  let ttl = ONE_HOUR;

  if (!json) {
    console.log("APOD: hoje falhou, usando ontem");
    json = await fetchApod(nasaDate(1));
    ttl = 15 * 60 * 1000;
  }

  if (!json) return null;

  const apod = {
    date: json.date,
    title: json.title,
    explanation: json.explanation,
    url: json.url,
    media_type: json.media_type,
  };

  apodCache.data = apod;
  apodCache.expiresAt = Date.now() + ttl;
  return apod;
}

// Traduções guardadas por "data:idioma", ex.: "2026-11-28:pt"
const translationCache = new Map();

app.get("/api/apod", async (req, res) => {
  try {
    const apod = await getApod();
    if (!apod) {
      return res.status(502).json({ error: "Não foi possível buscar a imagem do dia" });
    }

    // Sem idioma, inglês ou idioma desconhecido: devolve o original
    const lang = req.query.lang;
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
    translationCache.set(key, translated);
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

/* --- ROTA EXISTENTE: Gerar imagem do céu --- */
app.get("/api/sky", async (req, res) => {
  try {
    const { lat, lon } = req.query;

    if (!lat || !lon) {
      return res.status(400).json({ error: "Latitude e longitude são obrigatórias" });
    }

    const response = await fetch(
      "https://api.astronomyapi.com/api/v2/studio/star-chart",
      {
        method: "POST",
        headers: {
          Authorization: process.env.ASTRONOMY_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          style: "default",
          observer: {
            latitude: Number(lat),
            longitude: Number(lon),
            date: new Date().toISOString().split("T")[0],
          },
          view: {
            type: "constellation",
            parameters: {
              constellation: "ori",
            },
          },
        }),
      }
    );

    const data = await response.json();

    if (!data?.data?.imageUrl) {
      return res.json({ imageUrl: null });
    }

    res.json({ imageUrl: data.data.imageUrl });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao buscar o céu" });
  }
});

/* --- RODAR BACKEND --- */
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🌌 Backend rodando em http://localhost:${PORT}`);
});
