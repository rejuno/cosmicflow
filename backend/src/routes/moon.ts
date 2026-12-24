import { Router } from "express";
import { getMoon } from "../services/moon.ts";

const router = Router();

// GET /api/moon → fase da Lua de hoje (calculada, sem API externa)
router.get("/", (_req, res) => {
  res.json(getMoon());
});

export default router;
