import express from "express";
import cors from "cors";
import { FIRST_APOD, isValidApodDate } from "./lib/nasa.js";
import { getApodInLanguage } from "./services/apod.js";
import { getMoon } from "./services/moon.js";
import { getAstronautOfTheDay } from "./services/astronaut.js";
import { getSkyChart } from "./services/sky.js";

const app = express();
app.use(cors());
app.use(express.json());
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

/* --- APOD: imagem astronômica do dia (NASA), com cache por data --- */
app.get("/api/apod", async (req, res) => {
  try {
    const { date, lang } = req.query;

    // Validação: data é opcional, mas se vier precisa ser válida
    if (date !== undefined && !isValidApodDate(date)) {
      return res
        .status(400)
        .json({ error: `Data inválida: use AAAA-MM-DD entre ${FIRST_APOD} e hoje` });
    }

    const apod = await getApodInLanguage(date, lang);
    if (!apod) {
      return res.status(502).json({ error: "Não foi possível buscar a imagem do dia" });
    }
    res.json(apod);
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
app.get("/api/astronaut", async (req, res) => {
  const astronaut = await getAstronautOfTheDay();
  if (!astronaut) {
    return res.status(502).json({ error: "Não foi possível buscar as astronautas" });
  }
  res.json(astronaut);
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

    const chart = await getSkyChart(lat, lon);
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
