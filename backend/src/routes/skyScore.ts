import { Router } from "express";
import { z } from "zod";
import { getSkyScore } from "../services/skyScore.ts";
import { validateQuery } from "../middlewares/validate.ts";

const router = Router();
const DAY = 24 * 60 * 60 * 1000;

// "Hoje" no lugar pedido, não no servidor: cada 15° de longitude = 1 hora de fuso
function localDate(lon: number, daysAhead = 0): string {
  return new Date(Date.now() + (lon / 15) * 60 * 60 * 1000 + daysAhead * DAY)
    .toISOString()
    .slice(0, 10);
}

// Regras do ?lat=&lon=&date=
const skyScoreQuery = z
  .object({
    lat: z.coerce
      .number({ error: "Latitude é obrigatória e deve ser um número" })
      .min(-90, "Latitude deve estar entre -90 e 90")
      .max(90, "Latitude deve estar entre -90 e 90"),
    lon: z.coerce
      .number({ error: "Longitude é obrigatória e deve ser um número" })
      .min(-180, "Longitude deve estar entre -180 e 180")
      .max(180, "Longitude deve estar entre -180 e 180"),
    date: z
      .string({ error: "A data deve ser um texto AAAA-MM-DD" })
      .regex(/^\d{4}-\d{2}-\d{2}$/, "A data deve estar no formato AAAA-MM-DD")
      .optional(),
  })
  // A data depende da longitude (o "hoje" muda com o fuso), por isso a regra fica no objeto
  .superRefine(({ lon, date }, ctx) => {
    if (date === undefined) return;
    const first = localDate(lon);
    const last = localDate(lon, 7);
    if (date < first || date > last) {
      ctx.addIssue({
        code: "custom",
        path: ["date"],
        message: `A data deve estar entre ${first} e ${last} (hoje + 7 noites)`,
      });
    }
  })
  // Sem data: a noite de hoje no lugar pedido
  .transform((q) => ({ ...q, date: q.date ?? localDate(q.lon) }));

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
