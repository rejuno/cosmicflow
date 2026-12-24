import { Router } from "express";

const router = Router();

// GET /health → o servidor está de pé?
router.get("/", (_req, res) => {
  res.json({ status: "ok" });
});

export default router;
