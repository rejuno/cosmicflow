import { z } from "zod";
import { CANCEL_ANSWERS, MAX_PEOPLE } from "../domain/bookings.ts";
import { BookingStatus, CancelReason, PaymentMethod } from "../generated/prisma/enums.ts";
import { phone, text } from "./account.ts";
import { nightSky } from "./catalog.ts";

export const bookingBody = z.object({
  nightId: z.uuid({ error: "Escolha uma noite" }),
  people: z
    .int({ error: "Diga quantas pessoas vão" })
    .min(1, "Reserve para pelo menos 1 pessoa")
    .max(MAX_PEOPLE, `Cada reserva vai até ${MAX_PEOPLE} pessoas`),
  idempotencyKey: z
    .uuid({ error: "Falta o número da tentativa" })
    .describe("Sorteado a cada tentativa. Repetir o mesmo não cria outra reserva"),
  seenPriceCents: z
    .int({ error: "O preço visto deve ser um número" })
    .positive("O preço visto deve ser maior que zero")
    .optional()
    .describe("O preço por pessoa que a tela mostrou. Se ele mudou, a reserva é recusada"),
});
export type BookingBody = z.infer<typeof bookingBody>;

export const payment = z.object({
  amountCents: z.int().positive(),
  method: z.enum(PaymentMethod),
  date: z.iso.datetime(),
  receivedBy: z.string().describe("Quem da equipe recebeu"),
});

export const bookingSchema = z.object({
  id: z.uuid(),
  status: z.enum(BookingStatus),
  people: z.int().positive(),
  unitPriceCents: z.int().positive().describe("Preço por pessoa combinado na hora da reserva"),
  totalCents: z.int().positive().describe("Quanto pagar no local"),
  createdAt: z.iso.datetime(),
  night: z.object({
    id: z.uuid(),
    date: z.iso.date().describe("Data em que a noite começa, no horário de Brasília"),
    startsAt: z.iso.datetime().describe("Horário de início (UTC)"),
    tour: z.object({ slug: z.string(), name: z.string() }),
    place: z.object({ name: z.string(), city: z.string() }),
    guide: z.object({ name: z.string() }),
  }),
});
export type Booking = z.infer<typeof bookingSchema>;

const contactName = text(120).min(1, "Escreva o nome do contato");

// Uma reserva aberta, com o que só faz sentido ver nela
export const bookingDetail = bookingSchema.extend({
  travelers: z.array(z.string()).describe("Quem vai. Vazio até a pessoa informar"),
  guideNote: z.string().nullable(),
  emergencyContact: z.object({ name: z.string(), phone: z.string() }).nullable(),
  sky: nightSky,
  cancellation: z.object({
    allowed: z.boolean(),
    answer: z
      .enum(CANCEL_ANSWERS)
      .describe("O motivo: no prazo, céu fechado, tarde demais, sem previsão, já começou..."),
    freeUntil: z.iso.datetime().describe("Até quando cancela sem depender do céu"),
  }),
  cancelledAt: z.iso.datetime().nullable(),
  cancelReason: z.enum(CancelReason).nullable(),
});
export type BookingDetail = z.infer<typeof bookingDetail>;

// O que não vier é apagado: a tela manda sempre o formulário inteiro
export const travelersBody = z
  .object({
    travelers: z
      .array(text(80).min(3, "Escreva o nome de quem vai"), { error: "Escreva quem vai" })
      .min(1, "Escreva quem vai")
      .max(MAX_PEOPLE, `Cada reserva vai até ${MAX_PEOPLE} pessoas`),
    guideNote: text(300).optional().describe("Um recado para o guia"),
    emergencyContactName: contactName.optional(),
    emergencyContactPhone: phone.optional(),
  })
  .refine((body) => body.emergencyContactName || !body.emergencyContactPhone, {
    path: ["emergencyContactName"],
    error: "Escreva o nome do contato",
    when: ({ value }) => typeof value === "object",
  })
  .refine((body) => body.emergencyContactPhone || !body.emergencyContactName, {
    path: ["emergencyContactPhone"],
    error: "Escreva o telefone com DDD",
    when: ({ value }) => typeof value === "object",
  });
export type TravelersBody = z.infer<typeof travelersBody>;

export const bookingList = z.object({ data: z.array(bookingSchema) });
