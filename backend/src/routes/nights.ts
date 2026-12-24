import { Router } from "express";
import { validateQuery } from "../middlewares/validate.ts";
import { nightsQuery } from "../schemas/catalog.ts";
import { listNights } from "../services/nights.ts";

const router = Router();

// GET /v1/nights?tour=observacao&from=2027-01-01&page=1 → próximas noites, com a nota do céu
router.get("/", validateQuery(nightsQuery), async (_req, res) => {
  res.json(await listNights(res.locals.query));
});

export default router;
