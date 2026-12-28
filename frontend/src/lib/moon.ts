/*
 * FASE DA LUA: calculada a partir de uma Lua nova conhecida e do mês lunar (29,53 dias).
 * A nota do céu vem pronta do servidor. Isto serve só para o nome e o desenho.
 */
import { addDays } from "./format";
import { inTwoLanguages, type SiteLanguage } from "./language";

const LUNAR_MONTH = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const ONE_DAY = 24 * 60 * 60 * 1000;

// De 0 (nova) a 1, passando por 0,5 (cheia), às 22h de Brasília da data
export function moonPhase(date: string): number {
  const night = Date.parse(`${date}T22:00:00-03:00`);
  const cycles = (night - KNOWN_NEW_MOON) / ONE_DAY / LUNAR_MONTH;
  return cycles - Math.floor(cycles);
}

// Quanto da Lua está iluminado, de 0 a 1
export const moonLight = (phase: number) => (1 - Math.cos(2 * Math.PI * phase)) / 2;

// Com pouca luz, a Lua não apaga as estrelas
export const DARK_MOON = 0.25;

const HINTS = inTwoLanguages({
  pt: ["Ótima para ver a Via Láctea", "A Lua atrapalha um pouco", "A Lua clareia muito o céu"],
  en: [
    "Great for seeing the Milky Way",
    "The Moon gets in the way a little",
    "The Moon lights up the sky",
  ],
});
export function moonHint(phase: number, language: SiteLanguage = "pt"): string {
  const lit = moonLight(phase);
  return HINTS[language][lit < DARK_MOON ? 0 : lit < 0.6 ? 1 : 2];
}

const NAMES = inTwoLanguages({
  pt: [
    "Lua nova",
    "Lua crescente",
    "Quarto crescente",
    "Crescente gibosa",
    "Lua cheia",
    "Minguante gibosa",
    "Quarto minguante",
    "Lua minguante",
  ],
  en: [
    "New Moon",
    "Waxing crescent",
    "First quarter",
    "Waxing gibbous",
    "Full Moon",
    "Waning gibbous",
    "Last quarter",
    "Waning crescent",
  ],
});
const PHASE_ENDS = [0.03, 0.22, 0.28, 0.47, 0.53, 0.72, 0.78, 0.97];
export function moonName(phase: number, language: SiteLanguage = "pt"): string {
  const index = PHASE_ENDS.findIndex((end) => phase < end);
  return NAMES[language][Math.max(0, index)]; // depois da última, é nova outra vez
}

// O contorno da parte clara, num quadro de 44 por 44. Quem desenha espelha: veja Moon.tsx
export function litShape(phase: number): string {
  const bulge = Math.cos(2 * Math.PI * phase);
  const [outer, thin] = phase < 0.5 ? [1, bulge > 0 ? 0 : 1] : [0, bulge > 0 ? 1 : 0];
  return `M22 2 A20 20 0 0 ${outer} 22 42 A${Math.abs(bulge) * 20} 20 0 0 ${thin} 22 2Z`;
}

// A primeira foto do dia da NASA. Antes dela não há o que mostrar (o servidor responde 400)
export const FIRST_PHOTO = "1995-06-16";

// O dia da próxima Lua nova ou cheia: quando o ciclo recomeça ou passa da metade
export function nextMoon(which: "new" | "full", today: string): { date: string; days: number } {
  for (let days = 1; ; days++) {
    const date = addDays(today, days);
    const [before, after] = [moonPhase(addDays(date, -1)), moonPhase(date)];
    if (which === "new" ? after < before : before < 0.5 && after >= 0.5) return { date, days };
  }
}
