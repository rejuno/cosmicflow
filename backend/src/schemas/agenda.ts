import { z } from "zod";
import { DECISIONS } from "../domain/agenda.ts";
import { NightStatus } from "../generated/prisma/enums.ts";
import { nightSchema, nightSky } from "./catalog.ts";

export const agendaQuery = z.object({
  month: z
    .string({ error: "Diga o mês, como 2026-12" })
    .regex(/^20\d{2}-(0[1-9]|1[0-2])$/, "O mês deve ser como 2026-12")
    .describe("O mês, no formato AAAA-MM"),
});

// A noite como a dona vê: também as que já passaram e as canceladas
export const agendaNight = nightSchema
  .pick({ id: true, date: true, startsAt: true, seats: true })
  .extend({
    status: z.enum(NightStatus),
    takenSeats: z.int().min(0).describe("Vagas ocupadas agora"),
    tour: z.object({ slug: z.string(), name: z.string() }),
    guide: z.object({ id: z.uuid(), name: z.string() }),
    sky: nightSky.nullable().describe("Vazio se a noite já começou ou foi cancelada"),
  });
export type AgendaNight = z.infer<typeof agendaNight>;

export const agendaMonth = z.object({ data: z.array(agendaNight) });

export const overview = z.object({
  numbers: z.object({
    nights: z.int().min(0).describe("Noites abertas nos próximos 30 dias"),
    seats: z.int().min(0).describe("Vagas dessas noites"),
    takenSeats: z.int().min(0).describe("Vagas já ocupadas nelas"),
    toReceiveCents: z.int().min(0).describe("Quanto as reservas delas somam, para pagar no local"),
    weekNights: z.int().min(0).describe("Noites abertas nos próximos 7 dias"),
    weekPeople: z.int().min(0).describe("Pessoas esperadas nelas"),
  }),
  next: agendaNight.nullable().describe("A próxima noite que já tem reserva"),
  week: z.array(agendaNight).describe("As noites dos próximos 7 dias"),
  decisions: z
    .array(z.object({ kind: z.enum(DECISIONS), night: agendaNight }))
    .describe("O que pede uma decisão: céu fechado com reservas, ou poucas reservas"),
});
export type Overview = z.infer<typeof overview>;
