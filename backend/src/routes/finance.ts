// O FINANCEIRO. Só para a dona
import { Router } from "express";
import { agencyToday } from "../domain/agencyDay.ts";
import { requirePermission } from "../middlewares/auth.ts";
import { validateQuery } from "../middlewares/validate.ts";
import type { Me } from "../schemas/account.ts";
import { financeQuery } from "../schemas/finance.ts";
import { exportFinance, getFinance } from "../services/finance.ts";

const router = Router();
const ownerOf = (res: { locals: object }) => res.locals as { user: Me; workspaceId: string };
// A permissão vem antes de conferir o pedido
router.use(...requirePermission("finance:read"));

// GET /v1/agenda/finance?period=month → recebido, a conferir e previsto
router.get("/", validateQuery(financeQuery), async (_req, res) => {
  res.json(await getFinance(ownerOf(res).workspaceId, res.locals.query.period));
});

// GET /v1/agenda/finance/sheet?period=month → a planilha, com uma linha por noite
router.get("/sheet", validateQuery(financeQuery), async (_req, res) => {
  const { workspaceId, user } = ownerOf(res);
  const csv = await exportFinance(workspaceId, user.id, res.locals.query.period);
  const file = `trilha-celeste-financeiro-${agencyToday(new Date())}.csv`;
  res.type("text/csv").attachment(file).send(csv);
});

export default router;
