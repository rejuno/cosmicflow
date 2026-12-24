import { getMoonIllumination } from "suncalc";

/*
 * A suncalc devolve "phase" de 0 a 1:
 *   0 = Lua Nova, 0.25 = Quarto Crescente, 0.5 = Cheia, 0.75 = Quarto Minguante
 * As 4 fases principais são INSTANTES, então damos a elas uma janela de ±1 dia.
 */
const LUNAR_DAY = 1 / 29.53; // 1 dia em fração do ciclo lunar (29,53 dias)

// Nomes iguais aos da WeatherAPI, para o front mudar o mínimo
export function phaseName(phase: number): string {
  if (phase < LUNAR_DAY || phase > 1 - LUNAR_DAY) return "New Moon";
  if (phase < 0.25 - LUNAR_DAY) return "Waxing Crescent";
  if (phase < 0.25 + LUNAR_DAY) return "First Quarter";
  if (phase < 0.5 - LUNAR_DAY) return "Waxing Gibbous";
  if (phase < 0.5 + LUNAR_DAY) return "Full Moon";
  if (phase < 0.75 - LUNAR_DAY) return "Waning Gibbous";
  if (phase < 0.75 + LUNAR_DAY) return "Last Quarter";
  return "Waning Crescent";
}

export interface Moon {
  moon_phase: string;
  illumination: number;
  phase: number;
}

export function getMoon(date = new Date()): Moon {
  const { fraction, phase } = getMoonIllumination(date);
  return {
    moon_phase: phaseName(phase),
    illumination: Math.round(fraction * 100), // % da Lua iluminada
    phase: Number(phase.toFixed(3)),
  };
}
