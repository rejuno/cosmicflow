import { z } from "zod";
import { forecastNights } from "../lib/night.ts";
import { isoDate } from "./common.ts";

export const skyLevelSchema = z
  .enum(["good", "fair", "poor"])
  .describe("bom (7 ou mais), médio (de 4 a 6,9) ou fechado (abaixo de 4)");

// Regras do ?lat=&lon=&date=
export const skyScoreParams = z.object({
  lat: z.coerce
    .number({ error: "Latitude é obrigatória e deve ser um número" })
    .min(-90, "Latitude deve estar entre -90 e 90")
    .max(90, "Latitude deve estar entre -90 e 90"),
  lon: z.coerce
    .number({ error: "Longitude é obrigatória e deve ser um número" })
    .min(-180, "Longitude deve estar entre -180 e 180")
    .max(180, "Longitude deve estar entre -180 e 180"),
  date: isoDate
    .optional()
    .describe("Data em que a noite começa. Sem ela, vale a noite de hoje no lugar pedido"),
});

export const skyScoreQuery = skyScoreParams
  // A data depende do lugar (o "hoje" muda com o fuso), por isso a regra fica no objeto
  .superRefine(({ lat, lon, date }, ctx) => {
    if (date === undefined) return;
    const { first, last } = forecastNights(lat, lon, Date.now());
    if (date < first || date > last) {
      ctx.addIssue({
        code: "custom",
        path: ["date"],
        message: `A data deve estar entre ${first} e ${last} (hoje + 7 noites)`,
      });
    }
  })
  // Sem data: a noite de hoje, ou a que ainda não acabou
  .transform((q) => ({ ...q, date: q.date ?? forecastNights(q.lat, q.lon, Date.now()).first }));

const percent = z.number().min(0).max(100);

// Ou o céu escurece e há uma nota, ou não escurece e há um motivo
export const skyScoreResult = z.union([
  z.object({
    date: z.iso.date(),
    score: z.number().min(0).max(10),
    level: skyLevelSchema,
    cloudCover: percent.describe("% de nuvens na noite"),
    moonIllumination: percent.describe("% da Lua acesa"),
    moonUpFraction: percent.describe("% da noite com a Lua no céu"),
    darkStart: z.iso.datetime().describe("Quando escurece (UTC)"),
    darkEnd: z.iso.datetime().describe("Quando clareia (UTC)"),
  }),
  z.object({ date: z.iso.date(), score: z.null(), reason: z.string() }),
]);
export type SkyScoreResult = z.infer<typeof skyScoreResult>;
