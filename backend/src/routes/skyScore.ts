import { Router } from "express";
import { getSkyScore } from "../services/skyScore.ts";
import { validateQuery } from "../middlewares/validate.ts";
import { skyScoreQuery } from "../schemas/skyScore.ts";

const router = Router();

// GET /v1/sky-score?lat=-22.9&lon=-43.2&date=2026-12-05 → nota do céu de 0 a 10
router.get("/", validateQuery(skyScoreQuery), async (_req, res) => {
  const { lat, lon, date } = res.locals.query;

  const result = await getSkyScore(lat, lon, date);
  if (!result) {
    return res.status(502).json({ error: "Não foi possível buscar a previsão do tempo" });
  }
  res.json(result);
});

export default router;
