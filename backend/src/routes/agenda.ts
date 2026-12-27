import { Router } from "express";
import { requirePermission } from "../middlewares/auth.ts";
import { validateBody, validateQuery } from "../middlewares/validate.ts";
import { agendaQuery, nightsBody } from "../schemas/agenda.ts";
import { getAgendaMonth, getNightOptions, getOverview, openWeeks } from "../services/agenda.ts";

const router = Router();
const copyOf = (res: { locals: object }) => (res.locals as { workspaceId: string }).workspaceId;

// A permissão vem antes de conferir o pedido: quem não pode nem descobre se ele estava certo
router.use(["/options", "/nights"], ...requirePermission("nights:open"));

// GET /v1/agenda/options → o que o formulário de nova noite já traz preenchido
router.get("/options", async (_req, res) => {
  res.json(await getNightOptions(copyOf(res)));
});

// POST /v1/agenda/nights → abre uma noite, ou uma por semana
router.post("/nights", validateBody(nightsBody), async (_req, res) => {
  res.status(201).json(await openWeeks(copyOf(res), res.locals.body));
});

// Daqui para baixo, só leitura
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
