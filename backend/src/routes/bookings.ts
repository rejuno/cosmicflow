import { Router } from "express";
import { z } from "zod";
import { requirePermission } from "../middlewares/auth.ts";
import { validateBody } from "../middlewares/validate.ts";
import { HttpError } from "../lib/errors.ts";
import type { Me } from "../schemas/account.ts";
import { bookingBody, travelersBody } from "../schemas/bookings.ts";
import { offerAnswer } from "../schemas/reschedule.ts";
import { answerOwnOffer, readOwnOffer } from "../services/reschedule.ts";
import {
  book,
  cancel,
  getBookingDetail,
  listBookings,
  setTravelers,
} from "../services/bookings.ts";

const router = Router();
router.use(...requirePermission("bookings:own"));

// Quem pede vem da sessão, nunca do corpo do pedido
const currentUser = (res: { locals: object }) => res.locals as { user: Me; workspaceId: string };

// Um id impossível nem chega ao banco
function ownBooking(value: unknown, res: { locals: object }) {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw new HttpError(404, "Reserva não encontrada");
  const { user, workspaceId } = currentUser(res);
  return { workspaceId, customerId: user.id, id: id.data };
}

// POST /v1/bookings → reserva
router.post("/", validateBody(bookingBody), async (_req, res) => {
  const { user, workspaceId } = currentUser(res);
  const { isNew, booking } = await book({ ...res.locals.body, workspaceId, customerId: user.id });
  res.status(isNew ? 201 : 200).json(booking);
});

// GET /v1/bookings → as minhas reservas
router.get("/", async (_req, res) => {
  const { user, workspaceId } = currentUser(res);
  res.json({ data: await listBookings(workspaceId, user.id) });
});

// GET /v1/bookings/:id → uma reserva minha
router.get("/:id", async (req, res) => {
  res.json(await getBookingDetail(ownBooking(req.params.id, res)));
});

// POST /v1/bookings/:id/cancel → cancela, se o prazo ou o céu deixar. Não recebe motivo
router.post("/:id/cancel", async (req, res) => {
  res.json(await cancel(ownBooking(req.params.id, res)));
});

// PUT /v1/bookings/:id/travelers → quem vai, o recado para o guia e o contato de emergência
router.put("/:id/travelers", validateBody(travelersBody), async (req, res) => {
  res.json(await setTravelers(ownBooking(req.params.id, res), res.locals.body));
});

function ownOffer(value: unknown, res: { locals: object }) {
  const { id: bookingId, ...own } = ownBooking(value, res);
  return { ...own, bookingId };
}

// GET /v1/bookings/:id/reschedule → a remarcação que espera a minha resposta
router.get("/:id/reschedule", async (req, res) => {
  res.json(await readOwnOffer(ownOffer(req.params.id, res)));
});

// POST /v1/bookings/:id/reschedule → a mesma resposta do link do e-mail. Usar uma encerra a outra
router.post("/:id/reschedule", validateBody(offerAnswer), async (req, res) => {
  res.json(await answerOwnOffer(ownOffer(req.params.id, res), res.locals.body));
});

export default router;
