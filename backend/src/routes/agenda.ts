import { Router } from "express";
import { z } from "zod";
import { requireNightPermission, requirePermission } from "../middlewares/auth.ts";
import { validateBody, validateQuery } from "../middlewares/validate.ts";
import { HttpError } from "../lib/errors.ts";
import { agendaQuery, nightBody, nightsBody, tourBody } from "../schemas/agenda.ts";
import type { Me } from "../schemas/account.ts";
import { prepBody, reportBody, swapBody } from "../schemas/fieldWork.ts";
import { cancelSwap, keepGuide, markPrep, requestSwap, sendReport } from "../services/fieldWork.ts";
import { cancelNightBody } from "../schemas/reschedule.ts";
import { cancelWholeNight, listTargets } from "../services/reschedule.ts";
import { getAgendaMonth, getNightOptions, getOverview, openWeeks } from "../services/agenda.ts";
import { editNight, getNightDetail } from "../services/agendaNight.ts";
import { alertEmailBody, limitBody } from "../schemas/skyWatch.ts";
import { changeAlertEmail, changeLimit, checkNow, getSkyOffice } from "../services/skyWatch.ts";
import { editTour, listOfficeTours } from "../services/agendaTours.ts";

const router = Router();
const copyOf = (res: { locals: object }) => (res.locals as { workspaceId: string }).workspaceId;
const staffOf = (res: { locals: object }) => ({
  workspaceId: copyOf(res),
  actor: (res.locals as { user: Me }).user,
});
const personOf = (res: { locals: object }) => (res.locals as { user: { id: string } }).user.id;

// A permissão vem antes de conferir o pedido: quem não pode nem descobre se ele estava certo
router.get("/options", ...requirePermission("nights:open"));
router.post("/nights", ...requirePermission("nights:open"));
router.put("/nights/:id", ...requirePermission("nights:edit"));
router.use("/tours", ...requirePermission("prices:change"));
router.use("/sky", ...requirePermission("alerts:manage"));
// O guia também, só nas noites dele. Qual noite é, o serviço confere
router.get("/nights/:id/targets", ...requireNightPermission("nights:change"));
router.post("/nights/:id/cancel", ...requireNightPermission("nights:change"));
router.put(["/nights/:id/prep", "/nights/:id/report"], ...requireNightPermission("nights:field"));
router.post("/nights/:id/swap", ...requireNightPermission("swaps:ask"));
router.delete("/nights/:id/swap", ...requireNightPermission("swaps:ask"));
router.post("/nights/:id/swap/refuse", ...requirePermission("swaps:answer"));

// GET /v1/agenda/options → o que o formulário de nova noite já traz preenchido
router.get("/options", async (_req, res) => {
  res.json(await getNightOptions(copyOf(res)));
});

// POST /v1/agenda/nights → abre uma noite, ou uma por semana
router.post("/nights", validateBody(nightsBody), async (_req, res) => {
  res.status(201).json(await openWeeks(copyOf(res), personOf(res), res.locals.body));
});

// Um id impossível nem chega ao banco
function nightId(value: unknown): string {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw new HttpError(404, "Noite não encontrada");
  return id.data;
}

// PUT /v1/agenda/nights/:id → muda horário, guia e vagas, e avisa os clientes do novo horário
router.put("/nights/:id", validateBody(nightBody), async (req, res) => {
  res.json(await editNight(staffOf(res), nightId(req.params.id), res.locals.body));
});

// GET /v1/agenda/nights/:id → uma noite, com quem reservou. O guia abre as dele
router.get("/nights/:id", ...requireNightPermission("travelers:read"), async (req, res) => {
  res.json(await getNightDetail(staffOf(res), nightId(req.params.id)));
});

// PUT /v1/agenda/nights/:id/prep → um item do material: pronto ou não
router.put("/nights/:id/prep", validateBody(prepBody), async (req, res) => {
  res.json(await markPrep(staffOf(res), nightId(req.params.id), res.locals.body));
});

// PUT /v1/agenda/nights/:id/report → envia ou corrige o relatório
router.put("/nights/:id/report", validateBody(reportBody), async (req, res) => {
  res.json(await sendReport(staffOf(res), nightId(req.params.id), res.locals.body));
});

// POST /v1/agenda/nights/:id/swap → pede troca de guia. DELETE desiste
router.post("/nights/:id/swap", validateBody(swapBody), async (req, res) => {
  res.json(await requestSwap(staffOf(res), nightId(req.params.id), res.locals.body.reason));
});
router.delete("/nights/:id/swap", async (req, res) => {
  res.json(await cancelSwap(staffOf(res), nightId(req.params.id)));
});

// POST /v1/agenda/nights/:id/swap/refuse → a noite continua com quem pediu. Aceitar é mudar o guia
router.post("/nights/:id/swap/refuse", async (req, res) => {
  res.json(await keepGuide(staffOf(res), nightId(req.params.id)));
});

// GET /v1/agenda/nights/:id/targets → as noites que podem receber este grupo
router.get("/nights/:id/targets", async (req, res) => {
  res.json(await listTargets(staffOf(res), nightId(req.params.id)));
});

// POST /v1/agenda/nights/:id/cancel → cancela a noite e move o grupo, ou pede outra data a cada um
router.post("/nights/:id/cancel", validateBody(cancelNightBody), async (req, res) => {
  res.json(await cancelWholeNight(staffOf(res), nightId(req.params.id), res.locals.body));
});

// GET /v1/agenda/tours → os passeios, com o que a dona pode mudar
router.get("/tours", async (_req, res) => {
  res.json({ data: await listOfficeTours(copyOf(res)) });
});

// PUT /v1/agenda/tours/:slug → preço, vagas de costume e resumo
router.put("/tours/:slug", validateBody(tourBody), async (req, res) => {
  res.json(await editTour(copyOf(res), personOf(res), req.params.slug ?? "", res.locals.body));
});

// GET /v1/agenda/sky → a previsão, as noites em risco e quem recebe os alertas
router.get("/sky", async (_req, res) => {
  res.json(await getSkyOffice(copyOf(res)));
});

// POST /v1/agenda/sky/check → confere agora, sem esperar o robô. Repetir não repete avisos
router.post("/sky/check", async (_req, res) => {
  res.json(await checkNow(copyOf(res)));
});

// PUT /v1/agenda/sky/limit → abaixo de qual nota a equipe é avisada
router.put("/sky/limit", validateBody(limitBody), async (_req, res) => {
  res.json(await changeLimit(copyOf(res), personOf(res), res.locals.body.limit));
});

// PUT /v1/agenda/sky/people/:id → liga ou desliga os alertas por e-mail de alguém da equipe
router.put("/sky/people/:id", validateBody(alertEmailBody), async (req, res) => {
  const id = z.uuid().safeParse(req.params.id);
  if (!id.success) throw new HttpError(404, "Pessoa não encontrada na equipe");
  const { byEmail } = res.locals.body;
  res.json(await changeAlertEmail(copyOf(res), personOf(res), id.data, byEmail));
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
