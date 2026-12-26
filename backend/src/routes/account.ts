import { fromNodeHeaders } from "better-auth/node";
import { Router } from "express";
import {
  confirmationLimit,
  demoLimits,
  emailLimits,
  linkLimit,
  signInLimits,
  signUpLimit,
} from "../middlewares/accountLimits.ts";
import { requirePermission, requireUser, sendCookies } from "../middlewares/auth.ts";
import { validateBody, validateQuery } from "../middlewares/validate.ts";
import {
  demoBody,
  emailBody,
  linkBody,
  newPasswordBody,
  signInBody,
  signUpBody,
} from "../schemas/account.ts";
import { nightsQuery } from "../schemas/catalog.ts";
import { listTeam, signIn, signOut, signUp } from "../services/account.ts";
import { enterDemo } from "../services/demo.ts";
import {
  askEmailConfirmation,
  confirmEmail,
  forgotPassword,
  resetPassword,
  welcome,
} from "../services/emailLinks.ts";
import { listNights } from "../services/nights.ts";
import { listTours } from "../services/tours.ts";

const router = Router();

// POST /v1/auth/sign-up → cria a conta de cliente e já entra
router.post("/auth/sign-up", signUpLimit, validateBody(signUpBody), async (req, res) => {
  const { data, cookies } = await signUp(res.locals.body, fromNodeHeaders(req.headers));
  await welcome(data);
  sendCookies(res, cookies);
  res.status(201).json({ user: data });
});

// POST /v1/auth/sign-in → entra, ou avisa que falta o código do celular
router.post("/auth/sign-in", validateBody(signInBody), ...signInLimits, async (req, res) => {
  const { data, cookies } = await signIn(res.locals.body, fromNodeHeaders(req.headers));
  sendCookies(res, cookies);
  res.json(data);
});

// POST /v1/auth/demo → entra em uma cópia particular, como cliente, guia ou dona
router.post("/auth/demo", ...demoLimits, validateBody(demoBody), async (req, res) => {
  const { data, cookies } = await enterDemo(res.locals.body, fromNodeHeaders(req.headers));
  sendCookies(res, cookies);
  res.json({ user: data });
});

// POST /v1/auth/forgot-password → pede o link de criar outra senha
router.post("/auth/forgot-password", validateBody(emailBody), ...emailLimits, async (_req, res) => {
  res.status(202).json(await forgotPassword(res.locals.body.email));
});

// POST /v1/auth/reset-password → troca a senha, com o código do link. Não entra na conta
router.post("/auth/reset-password", linkLimit, validateBody(newPasswordBody), async (_req, res) => {
  await resetPassword(res.locals.body);
  res.status(204).end();
});

// POST /v1/auth/confirm-email → confirma o e-mail, com o código do link
router.post("/auth/confirm-email", linkLimit, validateBody(linkBody), async (_req, res) => {
  await confirmEmail(res.locals.body.code);
  res.status(204).end();
});

// POST /v1/me/confirmation → pede outro link de confirmação
router.post("/me/confirmation", requireUser, confirmationLimit, async (_req, res) => {
  res.status(202).json(await askEmailConfirmation(res.locals.user));
});

// POST /v1/auth/sign-out → sai. Sem login, também responde certo: o resultado é o mesmo
router.post("/auth/sign-out", async (req, res) => {
  sendCookies(res, await signOut(fromNodeHeaders(req.headers)));
  res.status(204).end();
});

// GET /v1/me → quem está com a sessão aberta
router.get("/me", requireUser, (_req, res) => {
  res.json({ user: res.locals.user });
});

// GET /v1/me/tours e /v1/me/nights → os passeios e as noites da cópia de quem pede.
// Na demonstração, as noites do site público são de outra cópia, e reservar uma delas dá 404
router.get("/me/tours", requireUser, async (_req, res) => {
  res.json({ data: await listTours(res.locals.workspaceId) });
});
router.use("/me/nights", requireUser);
router.get("/me/nights", validateQuery(nightsQuery), async (_req, res) => {
  res.json(
    await listNights(res.locals.query, (res.locals as { workspaceId?: string }).workspaceId),
  );
});

// GET /v1/team → a equipe, com contato. Só para a dona
router.get("/team", ...requirePermission("team:manage"), async (_req, res) => {
  res.json({ data: await listTeam(res.locals.workspaceId) });
});

export default router;
