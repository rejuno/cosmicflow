import { Router } from "express";
import { requirePermission } from "../middlewares/auth.ts";
import { validateQuery } from "../middlewares/validate.ts";
import { agendaQuery } from "../schemas/agenda.ts";
import { getAgendaMonth, getOverview } from "../services/agenda.ts";

const router = Router();
const copyOf = (res: { locals: object }) => (res.locals as { workspaceId: string }).workspaceId;

// Antes de tudo: quem não pode ver nem descobre se o pedido estava certo
router.use(...requirePermission("agenda:read"));

// GET /v1/agenda?month=2026-12 → todas as noites do mês
router.get("/", validateQuery(agendaQuery), async (_req, res) => {
  res.json({ data: await getAgendaMonth(copyOf(res), res.locals.query.month) });
});

// GET /v1/agenda/overview → os números, a próxima saída e o que pede uma decisão
router.get("/overview", async (_req, res) => {
  res.json(await getOverview(copyOf(res)));
});

export default router;
