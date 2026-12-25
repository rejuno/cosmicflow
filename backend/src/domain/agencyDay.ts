// "Hoje" na Chapada, em AAAA-MM-DD
export function agencyToday(now: Date): string {
  return now.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

// Quantos anos a pessoa tem no dia dado. As duas datas em AAAA-MM-DD
export function ageOn(birthDate: string, today: string): number {
  const years = Number(today.slice(0, 4)) - Number(birthDate.slice(0, 4));
  // Compara "MM-DD": se o aniversário ainda não chegou, falta um ano
  return today.slice(5) < birthDate.slice(5) ? years - 1 : years;
}
