// O CALENDÁRIO DE UM MÊS: regra pura. O mês é "2026-12"
export const monthOf = (date: string) => date.slice(0, 7);

export function addMonths(month: string, count: number): string {
  const [year, number] = month.split("-").map(Number);
  return new Date(Date.UTC(year, number - 1 + count, 1)).toISOString().slice(0, 7);
}

// blanks: quantos espaços vazios antes do dia 1, com a semana começando no domingo
export function monthDays(month: string): { blanks: number; days: string[] } {
  const [year, number] = month.split("-").map(Number);
  const length = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return {
    blanks: new Date(Date.UTC(year, number - 1, 1)).getUTCDay(),
    days: Array.from({ length }, (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`),
  };
}
