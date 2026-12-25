// O CÓDIGO DO CELULAR: /v1/auth/two-factor. Os limites já vieram de /v1/auth, em app.ts
import { fromNodeHeaders } from "better-auth/node";
import { Router, type RequestHandler } from "express";
import { needsTwoFactor } from "../domain/permissions.ts";
import { HttpError } from "../lib/errors.ts";
import { codeLimit, twoFactorLimit } from "../middlewares/accountLimits.ts";
import { requireUser, sendCookies } from "../middlewares/auth.ts";
import { validateBody } from "../middlewares/validate.ts";
import { codeBody, passwordBody, removeTwoFactorBody, type Me } from "../schemas/account.ts";
import { activate, remove, setUp, verifySignIn } from "../services/twoFactor.ts";

const router = Router();

// POST /v1/auth/two-factor/verify → termina de entrar
router.post("/verify", codeLimit, validateBody(codeBody), async (req, res) => {
  const { data, cookies } = await verifySignIn(res.locals.body.code, fromNodeHeaders(req.headers));
  sendCookies(res, cookies);
  res.json({ user: data });
});

// Daqui para baixo, só quem já entrou. Não passa por can(), que exige o código já ativo
const currentUser = (res: { locals: object }) => (res.locals as { user: Me }).user;

const onlyWhoNeedsIt: RequestHandler = (_req, res, next) => {
  if (!needsTwoFactor(currentUser(res))) {
    throw new HttpError(403, "Esta conta não usa o código do celular");
  }
  next();
};
router.use(requireUser, onlyWhoNeedsIt, twoFactorLimit);

// POST /v1/auth/two-factor/setup → o QR Code e os códigos reserva
router.post("/setup", validateBody(passwordBody), async (req, res) => {
  res.json(await setUp(res.locals.body.password, fromNodeHeaders(req.headers)));
});

// POST /v1/auth/two-factor/activate → confere o primeiro código e ativa
router.post("/activate", validateBody(codeBody), async (req, res) => {
  const { data, cookies } = await activate(
    res.locals.body.code,
    currentUser(res),
    fromNodeHeaders(req.headers),
  );
  sendCookies(res, cookies);
  res.json({ user: data });
});

// POST /v1/auth/two-factor/remove → desliga, para trocar de celular
router.post("/remove", validateBody(removeTwoFactorBody), async (req, res) => {
  const { data, cookies } = await remove(
    res.locals.body,
    currentUser(res),
    fromNodeHeaders(req.headers),
  );
  sendCookies(res, cookies);
  res.json({ user: data });
});

export default router;
