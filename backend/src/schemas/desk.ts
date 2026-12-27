/* O BALCÃO: reservas, clientes, pagamento e presença */
import { z } from "zod";
import { Attendance, PaymentMethod } from "../generated/prisma/enums.ts";
import { email, fullName, phone, text } from "./account.ts";
import { bookingBody, bookingDetail, bookingSchema, payment } from "./bookings.ts";
import { pageNumber } from "./catalog.ts";
import { slug } from "./common.ts";

const search = text(80).default("").describe("Nome, e-mail ou telefone, com ou sem acento");
const page = {
  page: pageNumber("A página").max(1000, "A página vai até 1000").default(1),
  pageSize: pageNumber("O tamanho da página").max(50, "A página tem no máximo 50").default(20),
};
const paged = { page: z.int(), pageSize: z.int(), total: z.int() };

export const PERIODS = ["next", "past", "all"] as const;
export const SITUATIONS = ["all", "confirmed", "waiting", "to_check", "cancelled"] as const;

export const bookingsFilter = z.object({
  search,
  period: z.enum(PERIODS, { error: "Escolha próximas, passadas ou todas" }).default("next"),
  situation: z
    .enum(SITUATIONS, { error: "Escolha uma situação da lista" })
    .default("all")
    .describe("to_check: a noite passou, e não há pagamento nem falta"),
  tour: slug.optional(),
});
export type BookingsFilter = z.infer<typeof bookingsFilter>;
export const bookingsQuery = bookingsFilter.extend(page);
export type BookingsQuery = z.infer<typeof bookingsQuery>;

const customer = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
});

export const deskBooking = bookingSchema.extend({
  code: z.string().describe("O código curto, que o cliente também vê"),
  customer,
  attendance: z.enum(Attendance).nullable().describe("Veio, faltou, ou ninguém marcou"),
  payment: payment.nullable(),
  checkInOpen: z.boolean().describe("Se já dá para receber e marcar presença"),
});
export type DeskBooking = z.infer<typeof deskBooking>;

export const deskBookings = z.object({ data: z.array(deskBooking), ...paged });

export const deskBookingDetail = deskBooking.extend({
  ...bookingDetail.pick({
    travelers: true,
    guideNote: true,
    emergencyContact: true,
    cancelledAt: true,
    cancelReason: true,
  }).shape,
  cancellable: z.boolean().describe("A equipe cancela até o passeio começar, mesmo fora do prazo"),
  reschedule: z
    .object({
      from: z.iso.date().describe("A noite que a agência cancelou"),
      answerBy: z.iso.datetime(),
      expired: z.boolean().describe("O prazo acabou: a agência pode enviar outro link"),
    })
    .nullable()
    .describe("Só enquanto o cliente não respondeu a uma remarcação"),
  undonePayments: z
    .array(payment.extend({ undoneAt: z.iso.datetime(), undoneBy: z.string() }))
    .describe("Os que foram desfeitos. Nenhum é apagado"),
});
export type DeskBookingDetail = z.infer<typeof deskBookingDetail>;

// Para quem já tem cadastro, customerId. Para um cliente novo, os três dados dele
export const deskBookingBody = bookingBody
  .extend({
    customerId: z.uuid({ error: "Escolha o cliente" }).optional(),
    name: fullName.optional(),
    email: email.optional(),
    phone: phone.optional(),
  })
  // when: confere mesmo com outro campo errado, para todos os erros saírem juntos
  .refine((body) => body.customerId || body.name, {
    path: ["name"],
    error: "Escreva nome e sobrenome",
    when: ({ value }) => typeof value === "object",
  })
  .refine((body) => body.customerId || body.email, {
    path: ["email"],
    error: "Escreva o e-mail",
    when: ({ value }) => typeof value === "object",
  })
  .refine((body) => body.customerId || body.phone, {
    path: ["phone"],
    error: "Escreva o telefone com DDD",
    when: ({ value }) => typeof value === "object",
  });
export type DeskBookingBody = z.infer<typeof deskBookingBody>;

export const paymentBody = z.object({
  method: z.enum(PaymentMethod, { error: "Escolha Pix, cartão ou dinheiro" }),
});
export const attendanceBody = z.object({
  attendance: z
    .enum(Attendance, { error: "Diga se a pessoa veio ou faltou" })
    .nullable()
    .describe("null apaga a marca. Só a dona pode"),
});

// O guia troca "chegou" por "faltou", mas não apaga
export const fieldAttendanceBody = z.object({
  attendance: z.enum(Attendance, { error: "Diga se a pessoa veio ou faltou" }),
});

/* CLIENTES */

export const customersFilter = z.object({
  search,
  order: z.enum(["name", "newest"], { error: "Ordene por name ou newest" }).default("name"),
});
export type CustomersFilter = z.infer<typeof customersFilter>;
export const customersQuery = customersFilter.extend(page);
export type CustomersQuery = z.infer<typeof customersQuery>;

export const deskCustomer = customer.extend({
  trips: z.int().min(0).describe("Passeios em que veio"),
  missed: z.int().min(0),
  paidCents: z.int().min(0),
  lastTrip: z.iso.date().nullable(),
  nextTrip: z.iso.date().nullable(),
});
export type DeskCustomer = z.infer<typeof deskCustomer>;
export const deskCustomers = z.object({ data: z.array(deskCustomer), ...paged });

export const deskCustomerDetail = deskCustomer.extend({
  city: z.string().nullable(),
  since: z.iso.datetime().describe("Quando a ficha foi criada"),
  emergencyContact: bookingDetail.shape.emergencyContact,
  bookings: z.array(deskBooking).describe("Da mais nova para a mais antiga"),
});
export type DeskCustomerDetail = z.infer<typeof deskCustomerDetail>;
