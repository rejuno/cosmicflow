// O BALCÃO: as reservas e os clientes da agência inteira, o pagamento e a presença
import { Router, type Response } from "express";
import { z } from "zod";
import { agencyToday } from "../domain/agencyDay.ts";
import { HttpError } from "../lib/errors.ts";
import { deskBookingLimit } from "../middlewares/accountLimits.ts";
import { requireNightPermission, requirePermission } from "../middlewares/auth.ts";
import { validateBody, validateQuery } from "../middlewares/validate.ts";
import type { Me } from "../schemas/account.ts";
import {
  attendanceBody,
  bookingsFilter,
  bookingsQuery,
  customersFilter,
  customersQuery,
  deskBookingBody,
  paymentBody,
} from "../schemas/desk.ts";
import {
  bookForCustomer,
  cancelDeskBooking,
  exportBookings,
  exportCustomers,
  getCustomer,
  getDeskBooking,
  listCustomers,
  listDeskBookings,
  receivePayment,
  sendAnotherLink,
  setAttendance,
  undoLastPayment,
} from "../services/desk.ts";

const router = Router();
const deskOf = (res: { locals: object }) => {
  const { user, workspaceId } = res.locals as { user: Me; workspaceId: string };
  return { actor: user, workspaceId };
};

// Um id impossível nem chega ao banco
function idOf(value: unknown, message = "Reserva não encontrada"): string {
  const id = z.uuid().safeParse(value);
  if (!id.success) throw new HttpError(404, message);
  return id.data;
}

function sendSheet(res: Response, name: string, csv: string): void {
  const file = `trilha-celeste-${name}-${agencyToday(new Date())}.csv`;
  res.type("text/csv").attachment(file).send(csv);
}

// O guia recebe e marca presença nas noites dele. Qual noite é, o serviço confere
router.post("/bookings/:id/payment", ...requireNightPermission("attendance:record"));
router.put("/bookings/:id/attendance", ...requireNightPermission("attendance:record"));
router.post("/bookings/:id/payment/undo", ...requirePermission("attendance:undo"));

// POST /v1/agenda/bookings/:id/payment → recebeu no local. O valor é o da reserva
router.post("/bookings/:id/payment", validateBody(paymentBody), async (req, res) => {
  res.json(await receivePayment(deskOf(res), idOf(req.params.id), res.locals.body.method));
});

// POST /v1/agenda/bookings/:id/payment/undo → desfaz. A linha continua no banco
router.post("/bookings/:id/payment/undo", async (req, res) => {
  res.json(await undoLastPayment(deskOf(res), idOf(req.params.id)));
});

// PUT /v1/agenda/bookings/:id/attendance → veio, faltou ou, só para a dona, sem marca
router.put("/bookings/:id/attendance", validateBody(attendanceBody), async (req, res) => {
  res.json(await setAttendance(deskOf(res), idOf(req.params.id), res.locals.body.attendance));
});

// Daqui para baixo, só a dona
router.use(["/bookings", "/customers"], ...requirePermission("bookings:manage"));

// GET /v1/agenda/bookings → as reservas, com busca, filtros e páginas
router.get("/bookings", validateQuery(bookingsQuery), async (_req, res) => {
  res.json(await listDeskBookings(deskOf(res), res.locals.query));
});

// GET /v1/agenda/bookings/sheet → a planilha, com os mesmos filtros
router.get("/bookings/sheet", validateQuery(bookingsFilter), async (_req, res) => {
  sendSheet(res, "reservas", await exportBookings(deskOf(res), res.locals.query));
});

// GET /v1/agenda/bookings/:id
router.get("/bookings/:id", async (req, res) => {
  res.json(await getDeskBooking(deskOf(res), idOf(req.params.id)));
});

// POST /v1/agenda/bookings → reserva por um cliente, com as mesmas regras do site
router.post("/bookings", validateBody(deskBookingBody), deskBookingLimit, async (_req, res) => {
  const { isNew, booking } = await bookForCustomer(deskOf(res), res.locals.body);
  res.status(isNew ? 201 : 200).json(booking);
});

// POST /v1/agenda/bookings/:id/cancel → a pedido do cliente, mesmo fora do prazo
router.post("/bookings/:id/cancel", async (req, res) => {
  res.json(await cancelDeskBooking(deskOf(res), idOf(req.params.id)));
});

// POST /v1/agenda/bookings/:id/link → outro link, para quem perdeu o prazo da remarcação
router.post("/bookings/:id/link", deskBookingLimit, async (req, res) => {
  res.json(await sendAnotherLink(deskOf(res), idOf(req.params.id)));
});

// GET /v1/agenda/customers
router.get("/customers", validateQuery(customersQuery), async (_req, res) => {
  res.json(await listCustomers(deskOf(res), res.locals.query));
});

// GET /v1/agenda/customers/sheet
router.get("/customers/sheet", validateQuery(customersFilter), async (_req, res) => {
  sendSheet(res, "clientes", await exportCustomers(deskOf(res), res.locals.query));
});

// GET /v1/agenda/customers/:id → a ficha, com todas as reservas
router.get("/customers/:id", async (req, res) => {
  res.json(await getCustomer(deskOf(res), idOf(req.params.id, "Cliente não encontrado")));
});

export default router;
