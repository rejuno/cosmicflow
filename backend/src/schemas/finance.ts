// O FINANCEIRO: o que a dona pede e recebe. Todo valor em centavos, pela data do passeio
import { z } from "zod";
import { PERIODS } from "../domain/finance.ts";
import { isoDate } from "./common.ts";

export const financeQuery = z.object({
  period: z.enum(PERIODS, { error: "Escolha um período da lista" }).default("month"),
});

const cents = z.int().min(0);
const count = z.int().min(0);
const money = { receivedCents: cents, toCheckCents: cents, forecastCents: cents };

export const financeResponse = z.object({
  period: z.object({ from: isoDate, to: isoDate }),
  totals: z.object({
    ...money,
    toCheck: count.describe("Quantas reservas estão a conferir"),
    averageCents: cents.nullable().describe("Valor médio por pessoa. null: ninguém no período"),
    nights: count,
    cancelledNights: count,
    bookings: count,
    cancelledBookings: count,
    missedPeople: count,
  }),
  byTour: z.array(
    z.object({ slug: z.string(), name: z.string(), nights: count, people: count, ...money }),
  ),
  byMethod: z.array(
    z.object({ method: z.enum(["pix", "card", "cash"]), receivedCents: cents, payments: count }),
  ),
  weeks: z
    .array(z.object({ from: isoDate, to: isoDate, current: z.boolean(), ...money }))
    .describe("As 7 semanas que passaram, esta e as 3 que vêm. Não muda com o período"),
});
export type Finance = z.infer<typeof financeResponse>;
