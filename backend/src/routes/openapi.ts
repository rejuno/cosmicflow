import { Router } from "express";
import { openapi } from "../openapi.ts";

const router = Router();

// GET /v1/openapi.json → a descrição da API, para pessoas e ferramentas
router.get("/", (_req, res) => {
  res.json(openapi);
});

export default router;
