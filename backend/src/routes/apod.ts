import { Router } from "express";
import { z } from "zod";
import { FIRST_APOD, isValidApodDate } from "../lib/nasa.ts";
import { getApodInLanguage } from "../services/apod.ts";
import { validateQuery } from "../middlewares/validate.ts";

const router = Router();

// Regras do ?date=&lang=
const apodQuery = z.object({
  // Opcional; se vier, precisa ser uma data real entre o primeiro APOD e hoje
  date: z
    .string({ error: "A data deve ser um texto AAAA-MM-DD" })
    .refine(isValidApodDate, `Data inválida: use AAAA-MM-DD entre ${FIRST_APOD} e hoje`)
    .optional(),
  // Idioma desconhecido (ou ausente) vira inglês, em vez de erro: o widget pode
  // estar no site de uma pousada de qualquer país
  lang: z.enum(["pt", "en", "es", "ja"]).catch("en"),
});

// GET /api/apod?date=AAAA-MM-DD&lang=pt → imagem astronômica do dia (NASA)
router.get("/", validateQuery(apodQuery), async (_req, res) => {
  const { date, lang } = res.locals.query;

  const apod = await getApodInLanguage(date, lang);
  if (!apod) {
    return res.status(502).json({ error: "Não foi possível buscar a imagem do dia" });
  }
  res.json(apod);
});

export default router;
