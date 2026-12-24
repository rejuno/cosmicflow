import { Router } from "express";
import { getTour, listTours } from "../services/tours.ts";
import { slug } from "../schemas/common.ts";

const router = Router();

// GET /v1/tours → todos os passeios
router.get("/", async (_req, res) => {
  res.json({ data: await listTours() });
});

// GET /v1/tours/observacao → um passeio
router.get("/:slug", async (req, res) => {
  // Um nome impossível nem chega ao banco
  const parsed = slug.safeParse(req.params.slug);
  const tour = parsed.success ? await getTour(parsed.data) : null;
  if (!tour) return res.status(404).json({ error: "Passeio não encontrado" });
  res.json(tour);
});

export default router;
