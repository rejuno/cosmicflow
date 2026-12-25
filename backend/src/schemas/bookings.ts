import { z } from "zod";
import { MAX_PEOPLE } from "../domain/bookings.ts";
import { BookingStatus } from "../generated/prisma/enums.ts";

export const bookingBody = z.object({
  nightId: z.uuid({ error: "Escolha uma noite" }),
  people: z
    .int({ error: "Diga quantas pessoas vão" })
    .min(1, "Reserve para pelo menos 1 pessoa")
    .max(MAX_PEOPLE, `Cada reserva vai até ${MAX_PEOPLE} pessoas`),
  idempotencyKey: z
    .uuid({ error: "Falta o número da tentativa" })
    .describe("Sorteado a cada tentativa. Repetir o mesmo não cria outra reserva"),
});
export type BookingBody = z.infer<typeof bookingBody>;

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

export const bookingList = z.object({ data: z.array(bookingSchema) });
