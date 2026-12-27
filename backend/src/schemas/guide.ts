/* A ÁREA DO GUIA: o início, as noites feitas e as folgas */
import { z } from "zod";
import { RealSky } from "../generated/prisma/enums.ts";
import { agendaNight } from "./agenda.ts";

export const guideHome = z.object({
  nights: z
    .array(
      agendaNight.extend({
        durationMinutes: z.int().positive(),
        prep: z.object({ done: z.int().min(0), total: z.int().min(0) }),
        swapWaiting: z.boolean().describe("Pediu troca, e a dona ainda não respondeu"),
        skyAlert: z.boolean().describe("Há gente reservada, e a nota está abaixo do limite"),
      }),
    )
    .describe("As noites abertas de quem entrou, da mais perto para a mais longe"),
  toReport: z
    .array(z.object({ id: z.uuid(), date: z.iso.date(), tour: z.string() }))
    .describe("Noites que passaram sem relatório"),
});
export type GuideHome = z.infer<typeof guideHome>;

export const nightsDone = z.object({
  numbers: z.object({
    nights: z.int().min(0),
    came: z.int().min(0).describe("Pessoas que vieram"),
    presence: z.number().min(0).max(1).nullable().describe("Vieram, entre as marcadas"),
    toReport: z.int().min(0),
  }),
  data: z.array(
    z.object({
      id: z.uuid(),
      date: z.iso.date(),
      startsAt: z.iso.datetime(),
      tour: z.object({ slug: z.string(), name: z.string() }),
      people: z.int().positive().describe("Pessoas reservadas"),
      came: z.int().min(0),
      sky: z.enum(RealSky).nullable().describe("O céu contado no relatório. Vazio: falta fazer"),
    }),
  ),
});
export type NightsDone = z.infer<typeof nightsDone>;

export const daysOff = z.object({ data: z.array(z.iso.date()).describe("De hoje em diante") });
export type DaysOff = z.infer<typeof daysOff>;
