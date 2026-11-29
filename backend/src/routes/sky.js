import { Router } from "express";
import { getSkyChart } from "../services/sky.js";

const router = Router();

// GET /api/sky?lat=-23.55&lon=-46.63 → mapa estelar do céu acima do usuário
router.get("/", async (req, res) => {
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

export default router;
