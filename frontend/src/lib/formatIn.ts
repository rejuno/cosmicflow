/*
 * DATAS, HORAS E PREÇOS NO IDIOMA DA PÁGINA. Em português, são os de format.ts.
 * O horário continua sendo o de Brasília: é lá que o passeio acontece.
 */
import * as pt from "./format";
import type { SiteLanguage } from "./language";

const PORTUGUESE = {
  score: pt.formatScore,
  number: (value: number) => value.toLocaleString("pt-BR"),
  price: pt.formatPrice,
  day: pt.formatDay,
  time: pt.formatTime,
  hour: pt.formatHour,
  weekday: pt.formatWeekday,
  datePart: pt.formatDatePart,
  dayMonth: (date: string) =>
    `${Number(date.slice(8))} ${pt.formatDatePart(date, { month: "short" })}`,
  longDate: pt.formatLongDate,
  shortDate: pt.formatShortDate,
  duration: pt.formatDuration,
};

const datePart = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

const time = (instant: string) =>
  new Date(instant)
    .toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "America/Sao_Paulo",
    })
    .replace(/\s/g, " "); // o navegador usa um espaço especial antes de AM e PM

const ENGLISH: typeof PORTUGUESE = {
  score: (score) =>
    score.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
  number: (value) => value.toLocaleString("en-US"),
  // O preço é em reais nos dois idiomas
  price: (cents) =>
    (cents / 100).toLocaleString("en-US", {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    }),
  day: (date) => datePart(date, { month: "short", day: "numeric" }),
  time,
  hour: time,
  weekday: (date) => datePart(date, { weekday: "short" }),
  datePart,
  dayMonth: (date) => datePart(date, { month: "short", day: "numeric" }),
  longDate: (date) => datePart(date, { weekday: "long", month: "long", day: "numeric" }),
  shortDate: (date) => datePart(date, { weekday: "short", month: "short", day: "numeric" }),
  duration: (minutes) => {
    const rest = minutes % 60 ? `${minutes % 60}min` : "";
    return [minutes >= 60 ? `${Math.floor(minutes / 60)}h` : "", rest].filter(Boolean).join(" ");
  },
};

export type Format = typeof PORTUGUESE;
export const FORMATS: Record<SiteLanguage, Format> = { pt: PORTUGUESE, en: ENGLISH };
