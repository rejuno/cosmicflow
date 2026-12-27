// Números e datas como se escreve no Brasil. As datas da API vêm como AAAA-MM-DD

export const formatScore = (score: number) =>
  score.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

// 18000 → "R$ 180"; 18050 → "R$ 180,50"
export const formatPrice = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  });

// "2026-12-24" → "24/12"
export const formatDay = (date: string) => date.split("-").reverse().slice(0, 2).join("/");

// O horário vem em UTC, e o passeio acontece no horário de Brasília
export const formatTime = (instant: string) =>
  new Date(instant).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });

export const addMinutes = (instant: string, minutes: number) =>
  new Date(Date.parse(instant) + minutes * 60_000).toISOString();

export function addDays(date: string, days: number): string {
  const result = new Date(`${date}T12:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const formatWeekday = (date: string) => WEEKDAYS[new Date(`${date}T12:00:00Z`).getUTCDay()];

// "2026-12-27T01:43:00Z" → "26 de dez., 22:43"
export const formatMoment = (instant: string) =>
  new Date(instant).toLocaleString("pt-BR", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });

// "20:30" como se fala: "20h30". Hora cheia fica só "21h"
export const formatHour = (instant: string) =>
  formatTime(instant).replace(":", "h").replace("h00", "h").replace(/^0/, "");

// "2026-12-26" → "26", "dez" ou "sáb". O meio-dia em UTC evita que o fuso troque o dia
export const formatDatePart = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00:00Z`)
    .toLocaleDateString("pt-BR", { ...options, timeZone: "UTC" })
    .replace(".", "");

// "2026-12-26" → "sábado, 26 de dezembro"
export const formatLongDate = (date: string) =>
  formatDatePart(date, { weekday: "long", day: "numeric", month: "long" });

// "2026-12-26" → "sáb, 26 dez"
export const formatShortDate = (date: string) =>
  `${formatDatePart(date, { weekday: "short" })}, ${Number(date.slice(8))} ${formatDatePart(date, { month: "short" })}`;

// O dia de um instante, no fuso de Brasília e no formato da API
export const toBrasiliaDate = (instant: string | Date) =>
  new Date(instant).toLocaleDateString("sv-SE", { timeZone: "America/Sao_Paulo" });

// A data de hoje na Chapada
export const todayInBrasilia = () => toBrasiliaDate(new Date());

// Quando a demonstração se apaga: "em 26/12, às 0h45"
export function formatDemoEnd(instant: string): string {
  return `em ${formatDay(toBrasiliaDate(instant))}, às ${formatHour(instant)}`;
}

// 0.625 → "63%"
export const formatPercent = (share: number) => `${Math.round(share * 100)}%`;

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

// 20 → "20min"; 120 → "2h"; 150 → "2h30"
export function formatDuration(minutes: number): string {
  const rest = minutes % 60;
  if (minutes < 60) return `${rest}min`;
  return `${Math.floor(minutes / 60)}h${rest ? String(rest).padStart(2, "0") : ""}`;
}

export const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;
