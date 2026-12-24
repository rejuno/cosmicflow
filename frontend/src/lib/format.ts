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

export function addDays(date: string, days: number): string {
  const result = new Date(`${date}T12:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const formatWeekday = (date: string) => WEEKDAYS[new Date(`${date}T12:00:00Z`).getUTCDay()];
