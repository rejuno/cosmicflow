import { z } from "zod";
import { DECISIONS } from "../domain/agenda.ts";
import {
  Attendance,
  BookingStatus,
  NightCancelReason,
  NightStatus,
} from "../generated/prisma/enums.ts";
import { isNightTime, MAX_SEATS, MAX_WEEKS } from "../domain/newNights.ts";
import { text } from "./account.ts";
import { isoDate, slug } from "./common.ts";
import { payment } from "./bookings.ts";
import { nightSchema, nightSky } from "./catalog.ts";
import { nightWork } from "./fieldWork.ts";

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

const nightLabel = z.object({ id: z.uuid(), date: z.iso.date(), tour: z.string() });
export const overview = z.object({
  numbers: z.object({
    nights: z.int().min(0).describe("Noites abertas nos próximos 30 dias"),
    seats: z.int().min(0).describe("Vagas dessas noites"),
    takenSeats: z.int().min(0).describe("Vagas já ocupadas nelas"),
    toReceiveCents: z.int().min(0).describe("Quanto as reservas delas somam, para pagar no local"),
    weekNights: z.int().min(0).describe("Noites abertas nos próximos 7 dias"),
    weekPeople: z.int().min(0).describe("Pessoas esperadas nelas"),
  }),
  toCheck: z.int().min(0).describe("Reservas de noites passadas sem pagamento nem falta"),
  waiting: z.int().min(0).describe("Clientes que não responderam a uma remarcação"),
  skyLate: z.boolean().describe("O robô que confere o céu não aparece há mais de um dia"),
  next: agendaNight.nullable().describe("A próxima noite que já tem reserva"),
  week: z.array(agendaNight).describe("As noites dos próximos 7 dias"),
  swaps: z
    .array(z.object({ guide: z.string(), night: nightLabel }))
    .describe("Guias que pediram troca e esperam a sua resposta"),
  issues: z
    .array(z.object({ guide: z.string(), text: z.string(), night: nightLabel }))
    .describe("O que os guias contaram nos relatórios dos últimos 7 dias"),
  decisions: z
    .array(z.object({ kind: z.enum(DECISIONS), night: agendaNight }))
    .describe("O que pede uma decisão: céu abaixo do limite com reservas, ou poucas reservas"),
});
export type Overview = z.infer<typeof overview>;

/* ABRIR NOITES */

export const SKIP_REASONS = ["guide_busy", "guide_day_off", "tour_repeated"] as const;
export type SkipReason = (typeof SKIP_REASONS)[number];

const guideId = z.uuid({ error: "Escolha quem vai guiar" });
const time = z
  .string({ error: "Escolha o horário" })
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Escolha o horário")
  .refine(isNightTime, "O passeio começa entre 17h e 5h")
  .describe("Horário de Brasília. Depois da meia-noite, a noite continua sendo a de date");
const seats = z
  .int({ error: "Diga quantas vagas" })
  .min(1, "Abra pelo menos 1 vaga")
  .max(MAX_SEATS, `Cada noite tem até ${MAX_SEATS} vagas`);

export const nightsBody = z.object({
  tour: slug.describe("O passeio, como observacao"),
  guideId,
  date: isoDate.describe("A data da primeira noite"),
  time,
  seats,
  weeks: z
    .int({ error: "Diga por quantas semanas" })
    .min(1, "Repita por pelo menos 1 semana")
    .max(MAX_WEEKS, `Repita por até ${MAX_WEEKS} semanas`)
    .default(1)
    .describe("Quantas noites, uma por semana. 1 é só esta"),
});
export type NightsBody = z.infer<typeof nightsBody>;

export const nightsResult = z.object({
  created: z.array(z.iso.date()).describe("As datas abertas"),
  skipped: z
    .array(z.object({ date: z.iso.date(), reason: z.enum(SKIP_REASONS) }))
    .describe("As datas puladas: o guia tem passeio ou folga, ou o passeio já tem noite"),
});
export type NightsResult = z.infer<typeof nightsResult>;

// O que o formulário já traz preenchido
export const nightOptions = z.object({
  tours: z.array(
    z.object({
      slug: z.string(),
      name: z.string(),
      defaultSeats: z.int().positive(),
      time: z.string().nullable().describe("O horário da última noite deste passeio"),
      guideId: z.uuid().nullable().describe("Quem guiou a última, se continua na equipe"),
    }),
  ),
  guides: z.array(z.object({ id: z.uuid(), name: z.string() })),
});
export type NightOptions = z.infer<typeof nightOptions>;

/* UMA NOITE */

export const nightDetail = agendaNight.extend({
  work: nightWork,
  place: z.object({ name: z.string(), city: z.string() }),
  toReceiveCents: z.int().min(0).describe("Quanto falta receber. Quem faltou não conta"),
  receivedCents: z.int().min(0).describe("Quanto já foi pago no local"),
  checkInOpen: z.boolean().describe("Verdadeiro a partir do dia do passeio"),
  cancelReason: z.enum(NightCancelReason).nullable(),
  editable: z.boolean().describe("Falso se a noite já começou ou foi cancelada"),
  bookings: z
    .array(
      z.object({
        id: z.uuid(),
        status: z.enum(BookingStatus).describe("awaiting_customer: guarda lugar, sem confirmar"),
        people: z.int().positive(),
        totalCents: z.int().positive(),
        customer: z.object({ id: z.uuid(), name: z.string(), phone: z.string().nullable() }),
        travelers: z.array(z.string()).describe("Quem vai. Vazio até o cliente informar"),
        guideNote: z.string().nullable(),
        attendance: z.enum(Attendance).nullable().describe("Veio, faltou, ou ninguém marcou"),
        payment: payment.nullable(),
        emergencyContact: z.object({ name: z.string(), phone: z.string() }).nullable(),
      }),
    )
    .describe("Só as reservas que ocupam vaga"),
});
export type NightDetail = z.infer<typeof nightDetail>;

export const nightBody = z.object({ guideId, time, seats });
export type NightBody = z.infer<typeof nightBody>;

export const nightChanged = z.object({
  night: nightDetail,
  notified: z.int().min(0).describe("Quantos clientes vão receber o novo horário"),
});
export type NightChanged = z.infer<typeof nightChanged>;

/* OS PASSEIOS */

const MAX_PRICE = 5000;

export const officeTour = z.object({
  slug: z.string(),
  name: z.string(),
  summary: z.string(),
  priceCents: z.int().positive(),
  defaultSeats: z.int().positive().describe("As vagas de uma noite nova"),
  durationMinutes: z.int().positive(),
  place: z.object({ name: z.string(), city: z.string() }),
  nextNights: z.int().min(0).describe("Noites abertas que ainda vão acontecer"),
});
export type OfficeTour = z.infer<typeof officeTour>;
export const officeTours = z.object({ data: z.array(officeTour) });

export const tourBody = z.object({
  priceCents: z
    .int({ error: "Diga o preço, sem centavos" })
    .min(100, "O preço começa em R$ 1")
    .max(MAX_PRICE * 100, "O preço vai até R$ 5.000")
    .multipleOf(100, "Escreva o preço sem centavos")
    .describe("Vale só para as reservas novas"),
  defaultSeats: seats.describe("Vale para as noites abertas daqui em diante"),
  summary: text(200).min(20, "O resumo precisa de pelo menos 20 letras"),
});
export type TourBody = z.infer<typeof tourBody>;
