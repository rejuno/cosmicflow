import { Router } from "express";
import { getAstronautOfTheDay } from "../services/astronaut.ts";

const router = Router();

// GET /api/astronaut → astronauta do dia (mulheres no espaço, Wikidata)
router.get("/", async (_req, res) => {
  const astronaut = await getAstronautOfTheDay();
  if (!astronaut) {
    return res.status(502).json({ error: "Não foi possível buscar as astronautas" });
  }
  res.json(astronaut);
});

export default router;
