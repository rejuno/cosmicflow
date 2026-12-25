/*
 * FASE DA LUA: calculada a partir de uma Lua nova conhecida e do mês lunar (29,53 dias).
 * A nota do céu vem pronta do servidor. Isto serve só para o nome e o desenho.
 */
const LUNAR_MONTH = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const ONE_DAY = 24 * 60 * 60 * 1000;

// De 0 (nova) a 1, passando por 0,5 (cheia), às 22h de Brasília da data
export function moonPhase(date: string): number {
  const night = Date.parse(`${date}T22:00:00-03:00`);
  const cycles = (night - KNOWN_NEW_MOON) / ONE_DAY / LUNAR_MONTH;
  return cycles - Math.floor(cycles);
}

// Quanto da Lua está iluminado (de 0 a 1) decide o quanto ela apaga as estrelas
export function moonHint(phase: number): string {
  const lit = (1 - Math.cos(2 * Math.PI * phase)) / 2;
  if (lit < 0.25) return "Ótima para ver a Via Láctea";
  if (lit < 0.6) return "A Lua atrapalha um pouco";
  return "A Lua clareia muito o céu";
}

export function moonName(phase: number): string {
  if (phase < 0.03 || phase > 0.97) return "Lua nova";
  if (phase < 0.22) return "Lua crescente";
  if (phase < 0.28) return "Quarto crescente";
  if (phase < 0.47) return "Crescente gibosa";
  if (phase < 0.53) return "Lua cheia";
  if (phase < 0.72) return "Minguante gibosa";
  if (phase < 0.78) return "Quarto minguante";
  return "Lua minguante";
}
