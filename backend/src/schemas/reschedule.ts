/* CANCELAR OU REMARCAR UMA NOITE, E A RESPOSTA DO CLIENTE */
import { z } from "zod";
import { BookingStatus, NightCancelReason } from "../generated/prisma/enums.ts";
import { nightSchema } from "./catalog.ts";
import { linkBody } from "./account.ts";

const night = nightSchema.pick({ id: true, date: true, startsAt: true, guide: true });

export const cancelNightBody = z.object({
  reason: z.enum(NightCancelReason, { error: "Escolha o motivo" }),
  moveTo: z
    .uuid({ error: "Escolha a nova noite" })
    .optional()
    .describe("A noite que recebe o grupo inteiro. Sem ela, cada cliente escolhe a data"),
});
export type CancelNightBody = z.infer<typeof cancelNightBody>;

export const nightCancelled = z.object({
  notified: z.int().min(0).describe("Quantos clientes precisam responder"),
  movedTo: z.uuid().nullable(),
  emailed: z.boolean().describe("Falso: o site não envia e-mails, e a equipe precisa avisar"),
});
export type NightCancelled = z.infer<typeof nightCancelled>;

export const nightTargets = z.object({
  people: z.int().min(0).describe("Quantas pessoas mudam de noite"),
  data: z.array(
    night.extend({
      freeSeats: nightSchema.shape.freeSeats,
      sky: nightSchema.shape.sky,
      repeated: z.int().min(0).describe("Clientes do grupo que já têm reserva nesta noite"),
      fits: z.boolean().describe("Se o grupo inteiro pode ir"),
    }),
  ),
});
export type NightTargets = z.infer<typeof nightTargets>;

/* O CLIENTE */

export const offer = z.object({
  bookingId: z.uuid(),
  tour: z.object({ slug: z.string(), name: z.string() }),
  place: z.object({ name: z.string() }),
  people: z.int().positive(),
  totalCents: z.int().positive().describe("O combinado na reserva. Não muda com a data"),
  from: z.object({
    date: z.iso.date(),
    reason: z.enum(NightCancelReason).nullable(),
  }),
  night: night.nullable().describe("A noite em que a agência já guardou lugar"),
  answerBy: z.iso.datetime(),
  nights: z
    .array(nightSchema.pick({ id: true, date: true, startsAt: true, freeSeats: true, sky: true }))
    .describe("As outras noites do mesmo passeio em que o grupo cabe"),
});
export type Offer = z.infer<typeof offer>;

export const offerAnswer = z.discriminatedUnion(
  "answer",
  [
    z.object({ answer: z.literal("accept") }),
    z.object({
      answer: z.literal("choose"),
      nightId: z.uuid({ error: "Escolha uma noite" }),
    }),
    z.object({ answer: z.literal("cancel") }),
  ],
  { error: "Diga se aceita, escolhe outra noite ou cancela" },
);
export type OfferAnswer = z.infer<typeof offerAnswer>;

export const codeAnswer = z.intersection(linkBody, offerAnswer);
export type CodeAnswer = z.infer<typeof codeAnswer>;

export const answered = z.object({
  status: z.enum(BookingStatus),
  night: z.object({ date: z.iso.date(), startsAt: z.iso.datetime() }),
});
export type Answered = z.infer<typeof answered>;
