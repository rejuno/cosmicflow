// "Hoje" na Chapada, em AAAA-MM-DD
export function agencyToday(now: Date): string {
  return now.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

// O horário de Brasília de um instante, como "20:30"
export const agencyTime = (instant: Date) =>
  instant.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Sao_Paulo",
  });

export function addDays(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}

// "2026-12" → o primeiro e o último dia do mês
export function monthRange(month: string): { from: string; to: string } {
  const [year = 0, number = 1] = month.split("-").map(Number);
  const last = new Date(Date.UTC(year, number, 0)).toISOString().slice(0, 10);
  return { from: `${month}-01`, to: last };
}

// Quantos anos a pessoa tem no dia dado. As duas datas em AAAA-MM-DD
export function ageOn(birthDate: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4));
  // Compara "MM-DD": se o aniversário ainda não chegou, falta um ano
  return today.slice(5) < birthDate.slice(5) ? years - 1 : years;
}
