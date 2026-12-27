/* O TRABALHO DO GUIA: as noites dele, o material, o relatório, as folgas e as trocas */
import { z } from "zod";
import { PREP_ITEMS } from "../domain/fieldWork.ts";
import { RealSky } from "../generated/prisma/enums.ts";
import { text } from "./account.ts";

const score = z.enum(RealSky).describe("clear, some_clouds, many_clouds ou closed");

/* DENTRO DA PÁGINA DA NOITE */

export const nightWork = z.object({
  prep: z
    .array(z.object({ item: z.enum(PREP_ITEMS), label: z.string(), done: z.boolean() }))
    .describe("O material deste passeio, e o que já foi conferido"),
  reportOpen: z.boolean().describe("O relatório abre quando o passeio começa"),
  report: z
    .object({
      sky: score,
      seen: z.string(),
      issue: z.string().nullable().describe("Algo que a dona precisa saber"),
      author: z.string(),
      date: z.iso.datetime().describe("Quando foi enviado ou corrigido"),
    })
    .nullable(),
  swap: z
    .object({
      status: z.enum(["waiting", "refused"]),
      guide: z.string().describe("Quem pediu"),
      reason: z.string(),
      date: z.iso.datetime(),
    })
    .nullable()
    .describe("O último pedido de troca de quem guia agora. Sem resposta, a noite continua dele"),
});
export type NightWork = z.infer<typeof nightWork>;

export const prepBody = z.object({
  item: z.enum(PREP_ITEMS, { error: "Escolha um item da lista" }),
  done: z.boolean({ error: "Diga se o item está pronto" }),
});
export const reportBody = z.object({
  sky: z.enum(RealSky, { error: "Diga como estava o céu" }),
  seen: text(500).min(5, "Conte o que deu para ver, em poucas palavras"),
  issue: text(500)
    .optional()
    .transform((value) => value || undefined),
});
export type ReportBody = z.infer<typeof reportBody>;
export const swapBody = z.object({
  reason: text(300).min(5, "Conte o motivo para a dona"),
});
