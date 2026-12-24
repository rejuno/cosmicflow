import { Router } from "express";
import { z } from "zod";
import { getSkyChart } from "../services/sky.ts";
import { validateQuery } from "../middlewares/validate.ts";

const router = Router();

// Regras do ?lat=&lon=: chegam como texto, o coerce transforma em número
const skyQuery = z.object({
  lat: z.coerce
    .number({ error: "Latitude é obrigatória e deve ser um número" })
    .min(-90, "Latitude deve estar entre -90 e 90")
    .max(90, "Latitude deve estar entre -90 e 90"),
  lon: z.coerce
    .number({ error: "Longitude é obrigatória e deve ser um número" })
    .min(-180, "Longitude deve estar entre -180 e 180")
    .max(180, "Longitude deve estar entre -180 e 180"),
});

// GET /api/sky?lat=-23.55&lon=-46.63 → mapa estelar do céu acima do usuário
router.get("/", validateQuery(skyQuery), async (_req, res) => {
  const { lat, lon } = res.locals.query;

  const chart = await getSkyChart(lat, lon);
  if (!chart) {
    return res.status(502).json({ error: "Não foi possível gerar o mapa do céu" });
  }
  res.json(chart);
});

export default router;
