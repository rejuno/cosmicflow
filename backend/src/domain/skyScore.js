/*
 * NOTA DO CÉU (domínio): quão bom está o céu para observar estrelas, de 0 a 10.
 * Função pura: sem internet, sem banco, sem relógio. Mesma entrada → mesma saída.
 */

// Falha rápida: um valor impossível quer dizer bug antes daqui (API mudou, conta errada).
// Melhor um erro alto do que uma nota "bonita" e errada no site da pousada.
function assertRange(name, value, min, max) {
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`${name} deve estar entre ${min} e ${max} (recebido: ${value})`);
  }
}

export function skyScore({ cloudCover, moonIllumination, moonUpFraction }) {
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