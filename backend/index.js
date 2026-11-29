import express from "express";
import fetch from "node-fetch";
import cors from "cors";
import dotenv from "dotenv";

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

app.get("/api/apod", async (req, res) => {
  try {
    // 1. Cache válido? Responde direto
    if (apodCache.data && Date.now() < apodCache.expiresAt) {
      console.log("APOD: cache HIT");
      return res.json(apodCache.data);
    }

    // 2. Tenta hoje; se falhar, tenta ontem (plano B)
    console.log("APOD: cache MISS, buscando na NASA");
    let json = await fetchApod(nasaDate(0));
    let ttl = ONE_HOUR;

    if (!json) {
      console.log("APOD: hoje falhou, usando ontem");
      json = await fetchApod(nasaDate(1));
      ttl = 15 * 60 * 1000; // 15 min: logo tenta hoje de novo
    }

    // 3. Os dois falharam: erro do serviço externo
    if (!json) {
      return res.status(502).json({ error: "Não foi possível buscar a imagem do dia" });
    }

    // 4. Só os campos que o front usa
    const apod = {
      date: json.date,
      title: json.title,
      explanation: json.explanation,
      url: json.url,
      media_type: json.media_type,
    };

    // 5. Guarda no cache
    apodCache.data = apod;
    apodCache.expiresAt = Date.now() + ttl;

    res.json(apod);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao buscar a imagem do dia" });
  }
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
