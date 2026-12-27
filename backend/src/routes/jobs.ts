import { Router } from "express";
import { requireJobSecret } from "../middlewares/jobSecret.ts";
import { runDailyJob } from "../services/skyWatch.ts";

const router = Router();

// POST /v1/jobs/sky-watch → o robô do GitHub chama duas vezes por dia. Repetir não repete avisos
router.post("/sky-watch", requireJobSecret, async (_req, res) => {
  res.json(await runDailyJob());
});

export default router;
