/* O VIGIA DO CÉU: a tela da dona, os pedidos do cliente e a tarefa do robô */
import { z } from "zod";
import { agendaNight } from "./agenda.ts";
import { nightSchema, nightSky } from "./catalog.ts";

const score = z.number().min(0).max(10);
export const alertLimit = z
  .number({ error: "Diga a nota, de 1 a 9" })
  .min(1, "O limite vai de 1 a 9")
  .max(9, "O limite vai de 1 a 9")
  .multipleOf(0.5, "Use notas inteiras ou meias, como 4 ou 4,5");

export const skyOffice = z.object({
  limit: alertLimit.describe("A equipe recebe um alerta quando a nota fica abaixo disto"),
  checkedAt: z.iso.datetime().nullable().describe("Quando a última verificação terminou"),
  late: z.boolean().describe("O robô não aparece há mais de um dia"),
  emailed: z.boolean().describe("Falso: este site não envia e-mails"),
  risky: z.array(agendaNight).describe("Noites com reserva e nota abaixo do limite"),
  places: z
    .array(
      z.object({
        name: z.string(),
        days: z.array(
          z.object({
            date: z.iso.date(),
            sky: nightSky,
            night: z.object({ id: z.uuid(), tour: z.string() }).nullable(),
          }),
        ),
      }),
    )
    .describe("A previsão de cada lugar, de hoje até 7 dias"),
  people: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      role: z.enum(["guide", "owner"]),
      byEmail: z.boolean(),
    }),
  ),
  alerts: z
    .array(
      z.object({
        id: z.uuid(),
        date: z.iso.datetime(),
        score,
        people: z.int().positive().describe("Quantas pessoas estavam reservadas"),
        night: z.object({ id: z.uuid(), date: z.iso.date(), tour: z.string() }),
        to: z.array(z.string()).describe("Quem foi avisado"),
      }),
    )
    .describe("Os 10 mais recentes"),
});
export type SkyOffice = z.infer<typeof skyOffice>;

export const limitBody = z.object({ limit: alertLimit });
export const alertEmailBody = z.object({
  byEmail: z.boolean({ error: "Diga se a pessoa recebe os alertas" }),
});

export const skyChecked = z.object({
  nights: z.int().min(0).describe("Noites conferidas"),
  alerts: z.int().min(0).describe("Alertas novos para a equipe"),
  improved: z.int().min(0).describe("Clientes avisados de que o céu melhorou"),
  unavailable: z.int().min(0).describe("Noites sem previsão agora"),
});
export type SkyChecked = z.infer<typeof skyChecked>;

export const dailyJob = skyChecked.extend({
  openDemos: z.int().min(0).describe("Demonstrações que continuam, depois de apagar as vencidas"),
  cleaned: z.int().min(0).describe("Linhas com dados pessoais apagadas porque o prazo passou"),
});
export type DailyJob = z.infer<typeof dailyJob>;

export const watchList = z.object({
  emailed: z.boolean().describe("Falso: o aviso aparece só em Mensagens"),
  data: z.array(
    nightSchema
      .pick({ id: true, date: true, startsAt: true, sky: true })
      .extend({ tour: z.object({ slug: z.string(), name: z.string() }) }),
  ),
});
export type WatchList = z.infer<typeof watchList>;
