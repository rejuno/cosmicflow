import { Router } from "express";
import { z } from "zod";
import { requirePermission } from "../middlewares/auth.ts";
import { validateBody } from "../middlewares/validate.ts";
import { HttpError } from "../lib/errors.ts";
import type { Me } from "../schemas/account.ts";
import { bookingBody } from "../schemas/bookings.ts";
import { book, getBooking, listBookings } from "../services/bookings.ts";

const router = Router();
router.use(...requirePermission("bookings:own"));

// Quem pede vem da sessão, nunca do corpo do pedido
const currentUser = (res: { locals: object }) => res.locals as { user: Me; workspaceId: string };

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
  const id = z.uuid().safeParse(req.params.id);
  if (!id.success) throw new HttpError(404, "Reserva não encontrada");
  const { user, workspaceId } = currentUser(res);
  res.json(await getBooking(workspaceId, user.id, id.data));
});

export default router;
