// OS DADOS DE QUEM ENTROU: /v1/me/profile, /v1/me/data e /v1/me/erase
import { fromNodeHeaders } from "better-auth/node";
import { Router } from "express";
import { downloadLimit, eraseLimit } from "../middlewares/accountLimits.ts";
import { requirePermission, requireUser, sendCookies } from "../middlewares/auth.ts";
import { validateBody } from "../middlewares/validate.ts";
import type { Me } from "../schemas/account.ts";
import { eraseBody, profileBody } from "../schemas/privacy.ts";
import { changeProfile, downloadData, eraseAccount, getProfile } from "../services/privacy.ts";

const router = Router();
router.use(["/profile", "/erase"], ...requirePermission("profile:own"));
const own = ({ locals }: { locals: object }) => locals as { user: Me; workspaceId: string };

// GET /v1/me/profile → o que a pessoa contou no cadastro
router.get("/profile", async (_req, res) => {
  res.json(await getProfile(own(res)));
});

// PUT /v1/me/profile → corrige. O e-mail não muda por aqui
router.put("/profile", validateBody(profileBody), async (_req, res) => {
  res.json(await changeProfile(own(res), res.locals.body));
});

// GET /v1/me/data → um arquivo com tudo o que guardamos. Vale para a equipe também
router.get("/data", requireUser, downloadLimit, async (_req, res) => {
  const file = await downloadData(res.locals);
  res.attachment("meus-dados-trilha-celeste.json").type("application/json").send(file);
});

// POST /v1/me/erase → apaga a conta e sai. Pede a senha de novo: a tela pode ter ficado aberta
router.post("/erase", eraseLimit, validateBody(eraseBody), async (req, res) => {
  const { password } = res.locals.body;
  sendCookies(res, await eraseAccount(own(res), password, fromNodeHeaders(req.headers)));
  res.status(204).end();
});

export default router;
