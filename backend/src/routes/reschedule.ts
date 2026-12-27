// O LINK DE REMARCAÇÃO, para quem chega pelo e-mail sem entrar na conta.
// O código vem no corpo, nunca no endereço: assim ele não aparece em registros de acesso
import { Router } from "express";
import { linkLimit } from "../middlewares/accountLimits.ts";
import { validateBody } from "../middlewares/validate.ts";
import { linkBody } from "../schemas/account.ts";
import { codeAnswer } from "../schemas/reschedule.ts";
import { answerByCode, readOfferByCode } from "../services/reschedule.ts";

const router = Router();
router.use(linkLimit); // conta só os códigos errados

// POST /v1/reschedule → o que a agência propõe. Só mostra: abrir o link não responde nada
router.post("/", validateBody(linkBody), async (_req, res) => {
  res.json(await readOfferByCode(res.locals.body.code));
});

// POST /v1/reschedule/answer → aceita, escolhe outra noite ou cancela. Vale uma vez
router.post("/answer", validateBody(codeAnswer), async (_req, res) => {
  const { code, ...body } = res.locals.body;
  res.json(await answerByCode(code, body));
});

export default router;
