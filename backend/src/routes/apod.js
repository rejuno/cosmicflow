import { Router } from "express";
import { FIRST_APOD, isValidApodDate } from "../lib/nasa.js";
import { getApodInLanguage } from "../services/apod.js";

const router = Router();

// GET /api/apod?date=AAAA-MM-DD&lang=pt → imagem astronômica do dia (NASA)
router.get("/", async (req, res) => {
  try {
    const { date, lang } = req.query;

    // Validação: data é opcional, mas se vier precisa ser válida
    if (date !== undefined && !isValidApodDate(date)) {
      return res
        .status(400)
        .json({ error: `Data inválida: use AAAA-MM-DD entre ${FIRST_APOD} e hoje` });
    }

    const apod = await getApodInLanguage(date, lang);
    if (!apod) {
      return res.status(502).json({ error: "Não foi possível buscar a imagem do dia" });
    }
    res.json(apod);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Erro ao buscar a imagem do dia" });
  }
});

export default router;
