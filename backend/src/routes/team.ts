import { Router } from "express";
import { z } from "zod";
import { HttpError } from "../lib/errors.ts";
import { inviteLimit } from "../middlewares/accountLimits.ts";
import { requirePermission } from "../middlewares/auth.ts";
import { validateBody, validateQuery } from "../middlewares/validate.ts";
import { accessBody, activitiesQuery, inviteBody } from "../schemas/team.ts";
import { listActivities } from "../services/audit.ts";
import { getTeam, inviteGuide, resendInvite, setAccess } from "../services/team.ts";

const router = Router();
const who = (res: { locals: object }) => {
  const { user, workspaceId } = res.locals as { user: { id: string }; workspaceId: string };
  return { copy: workspaceId, me: user.id };
};

// A permissão vem antes de conferir o pedido: quem não pode nem descobre se ele estava certo
router.use("/team", ...requirePermission("team:manage"));
router.use("/activities", ...requirePermission("audit:read"));

// Um id impossível nem chega ao banco
function personId(value: unknown): string {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw new HttpError(404, "Guia não encontrado");
  return id.data;
}

// GET /v1/team → a equipe, com contato, e o que cada papel pode
router.get("/team", async (_req, res) => {
  res.json(await getTeam(who(res).copy));
});

// POST /v1/team → convida um guia. O link para criar a senha sai por e-mail
router.post("/team", validateBody(inviteBody), inviteLimit, async (_req, res) => {
  const { copy, me } = who(res);
  res.status(201).json(await inviteGuide(copy, me, res.locals.body));
});

// POST /v1/team/:id/invite → envia outro link, se o primeiro se perdeu ou venceu
router.post("/team/:id/invite", inviteLimit, async (req, res) => {
  res.json(await resendInvite(who(res).copy, personId(req.params.id)));
});

// PUT /v1/team/:id/access → retira ou devolve o acesso de um guia
router.put("/team/:id/access", validateBody(accessBody), async (req, res) => {
  const { copy, me } = who(res);
  res.json(await setAccess(copy, me, personId(req.params.id), res.locals.body.active));
});

// GET /v1/activities → quem mudou o quê, do mais novo para o mais antigo
router.get("/activities", validateQuery(activitiesQuery), async (_req, res) => {
  res.json(await listActivities(who(res).copy, res.locals.query));
});

export default router;
