/*
 * NOTA DO CÉU (domínio): quão bom está o céu para observar estrelas, de 0 a 10.
 * Função pura: sem internet, sem banco, sem relógio. Mesma entrada → mesma saída.
 */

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
  const clearSky = 1 - cloudCover / 100;
  // A Lua só atrapalha na parte da noite em que está no céu
  const darkness = 1 - moonIllumination * moonUpFraction;

  const score = 10 * (0.7 * clearSky + 0.3 * darkness);
  // 1 casa decimal, como nota de app: 7.6899999999999995 → 7.7
  return Math.round(score * 10) / 10;
}
