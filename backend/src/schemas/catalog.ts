import { z } from "zod";
import { FORECAST_DAYS } from "../lib/night.ts";
import { isoDate, slug } from "./common.ts";
import { skyLevelSchema } from "./skyScore.ts";

/* PASSEIOS */

export const tourSchema = z.object({
  slug: z.string(),
  name: z.string(),
  summary: z.string(),
  priceCents: z.int().positive().describe("Preço por pessoa, em centavos: 18000 é R$ 180,00"),
  durationMinutes: z.int().positive(),
  place: z.object({
    slug: z.string(),
    name: z.string(),
    city: z.string(),
    latitude: z.number(),
    longitude: z.number(),
  }),
});
export type Tour = z.infer<typeof tourSchema>;

export const tourList = z.object({ data: z.array(tourSchema) });

/* NOITES */

export const pageNumber = (name: string) =>
  z.coerce
    .number({ error: `${name} deve ser um número` })
    .int(`${name} deve ser um número inteiro`)
    .min(1, `${name} deve ser 1 ou mais`);

export const nightsQuery = z
  .object({
    tour: slug.optional().describe("Só as noites deste passeio, como observacao"),
    from: isoDate.optional().describe("A partir desta data"),
    to: isoDate.optional().describe("Até esta data"),
    page: pageNumber("A página").max(1000, "A página vai até 1000").default(1),
    pageSize: pageNumber("O tamanho da página").max(50, "A página tem no máximo 50").default(20),
  })
  .refine(({ from, to }) => !from || !to || from <= to, {
    path: ["to"],
    error: "A data final não pode vir antes da inicial",
  });
export type NightsQuery = z.infer<typeof nightsQuery>;

// A nota é um extra: sem ela, a noite aparece do mesmo jeito, e o "status" diz por quê
export const nightSky = z.discriminatedUnion("status", [
  z.object({
    status: z.literal("available"),
    score: z.number().min(0).max(10),
    level: skyLevelSchema,
  }),
  z.object({
    status: z
      .literal("too_early")
      .describe(`Falta mais de ${FORECAST_DAYS} dias: ainda não há previsão`),
  }),
  z.object({
    status: z.literal("unavailable").describe("A previsão do tempo não respondeu"),
  }),
]);
export type NightSky = z.infer<typeof nightSky>;

export const nightSchema = z.object({
  id: z.uuid(),
  date: z.iso.date().describe("Data em que a noite começa, no horário de Brasília"),
  startsAt: z.iso.datetime().describe("Horário de início (UTC)"),
  seats: z.int().positive().describe("Total de vagas"),
  freeSeats: z.int().min(0).describe("Vagas livres agora"),
  tour: tourSchema.pick({ slug: true, name: true, priceCents: true }),
  guide: z.object({ name: z.string() }),
  sky: nightSky,
});
export type Night = z.infer<typeof nightSchema>;

export const nightList = z.object({
  data: z.array(nightSchema),
  page: z.int(),
  pageSize: z.int(),
  total: z.int().describe("Quantas noites existem, somando todas as páginas"),
});
export type NightList = z.infer<typeof nightList>;
