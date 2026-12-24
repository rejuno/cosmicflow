/*
 * NOTA DO CÉU (domínio): quão bom está o céu para observar estrelas, de 0 a 10.
 * Função pura: sem internet, sem banco, sem relógio. Mesma entrada → mesma saída.
 * É um modelo simples, não ciência exata: ver docs/decisoes/0003-nota-do-ceu.md.
 */

// Quanto as nuvens pesam: abaixo de 1, poucas nuvens derrubam pouco a nota
const CLOUD_EXPONENT = 0.8;
// Lua cheia no céu a noite toda tira 45% da nota
const MOON_WEIGHT = 0.45;

// Faixas da nota: o único lugar onde estes limites existem
export const GOOD_SCORE = 7;
export const FAIR_SCORE = 4;

export type SkyLevel = "good" | "fair" | "poor";

// Falha rápida: um valor impossível quer dizer bug antes daqui (API mudou, conta errada).
// Melhor um erro alto do que uma nota "bonita" e errada no site da pousada.
function assertRange(name: string, value: number, min: number, max: number): void {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`${name} deve estar entre ${min} e ${max} (recebido: ${value})`);
  }
}

export interface SkyScoreInput {
  cloudCover: number; // % de nuvens, de 0 a 100
  moonIllumination: number; // parte acesa da Lua, de 0 a 1
  moonUpFraction: number; // parte da noite com a Lua no céu, de 0 a 1
}

export function skyScore({ cloudCover, moonIllumination, moonUpFraction }: SkyScoreInput): number {
  assertRange("cloudCover", cloudCover, 0, 100);
  assertRange("moonIllumination", moonIllumination, 0, 1);
  assertRange("moonUpFraction", moonUpFraction, 0, 1);

  // 0% de nuvens → 1 (perfeito); 100% → 0
  const clearSky = (1 - cloudCover / 100) ** CLOUD_EXPONENT;
  // A Lua só atrapalha na parte da noite em que está no céu
  const darkness = 1 - MOON_WEIGHT * moonIllumination * moonUpFraction;

  // Multiplica em vez de somar: nuvem é cortina. Fechada, não importa se está escuro
  const score = 10 * clearSky * darkness;
  // 1 casa decimal, como nota de app: 5.743491774985174 → 5.7
  return Math.round(score * 10) / 10;
}

export function skyLevel(score: number): SkyLevel {
  if (score >= GOOD_SCORE) return "good";
  if (score >= FAIR_SCORE) return "fair";
  return "poor";
}
