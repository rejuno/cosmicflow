// A ÁREA DO GUIA: só as noites, o grupo e as folgas de quem entrou
import { Router } from "express";
import { z } from "zod";
import { HttpError } from "../lib/errors.ts";
import { requireNightPermission, requirePermission } from "../middlewares/auth.ts";
import { validateBody } from "../middlewares/validate.ts";
import type { Me } from "../schemas/account.ts";
import { isoDate } from "../schemas/common.ts";
import { fieldAttendanceBody, paymentBody } from "../schemas/desk.ts";
import {
  addDayOff,
  dropDayOff,
  getDaysOff,
  getGuideHome,
  getNightsDone,
  markInField,
  receiveInField,
} from "../services/fieldWork.ts";

const router = Router();
const staffOf = (res: { locals: object }) => {
  const { user, workspaceId } = res.locals as { user: Me; workspaceId: string };
  return { actor: user, workspaceId };
};

// Um id impossível nem chega ao banco
function bookingId(value: unknown): string {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw new HttpError(404, "Reserva não encontrada");
  return id.data;
}
function dayOf(value: unknown): string {
  const date = isoDate.safeParse(value);
  if (!date.success) throw new HttpError(400, "Confira os campos", { date: "Escolha o dia" });
  return date.data;
}

// De qual noite é a reserva, o serviço confere, com a noite trancada
router.use("/bookings", ...requireNightPermission("attendance:record"));

// PUT /v1/guide/bookings/:id/attendance → chegou ou faltou. Repetir não muda nada: o celular que
// ficou sem sinal pode mandar de novo sem medo
router.put("/bookings/:id/attendance", validateBody(fieldAttendanceBody), async (req, res) => {
  const { attendance } = res.locals.body;
  res.json(await markInField(staffOf(res), bookingId(req.params.id), attendance));
});

// POST /v1/guide/bookings/:id/payment → recebeu no local
router.post("/bookings/:id/payment", validateBody(paymentBody), async (req, res) => {
  const { method } = res.locals.body;
  res.json(await receiveInField(staffOf(res), bookingId(req.params.id), method));
});

router.use(...requirePermission("guide:own"));

// GET /v1/guide → as próximas noites, e o que pede atenção
router.get("/", async (_req, res) => {
  res.json(await getGuideHome(staffOf(res)));
});

// GET /v1/guide/nights-done → as que já aconteceram, com quem veio e o relatório
router.get("/nights-done", async (_req, res) => {
  res.json(await getNightsDone(staffOf(res)));
});

// GET /v1/guide/days-off
router.get("/days-off", async (_req, res) => {
  res.json(await getDaysOff(staffOf(res)));
});

// PUT /v1/guide/days-off/2027-01-12 → folga neste dia. DELETE tira
router.put("/days-off/:date", async (req, res) => {
  res.json(await addDayOff(staffOf(res), dayOf(req.params.date)));
});
router.delete("/days-off/:date", async (req, res) => {
  res.json(await dropDayOff(staffOf(res), dayOf(req.params.date)));
});

export default router;
