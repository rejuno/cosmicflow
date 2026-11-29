import { Router } from "express";
import { getMoon } from "../services/moon.js";

const router = Router();

// GET /api/moon → fase da Lua de hoje (calculada, sem API externa)
router.get("/", (req, res) => {
  res.json(getMoon());
});

export default router;
