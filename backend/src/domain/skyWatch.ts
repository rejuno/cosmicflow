/*
 * O VIGIA DO CÉU (regras 6 e 9 de docs/regras.md). Regra pura.
 * Quem garante que o mesmo aviso não sai duas vezes é o banco (decisão 0021).
 */
import { FAIR_SCORE } from "./skyScore.ts";

const HOUR = 60 * 60 * 1000;

// O robô passa duas vezes por dia. Sem notícia dele por mais de um dia, a dona precisa saber
export const LATE_HOURS = 30;
export const isLate = (checkedAt: Date | null, now: Date) =>
  !checkedAt || now.getTime() - checkedAt.getTime() > LATE_HOURS * HOUR;

// Só há o que decidir se alguém reservou
export const needsAlert = (night: { people: number; score: number; limit: number }) =>
  night.people > 0 && night.score < night.limit;

// O limite da equipe é escolha da dona. Para o cliente, vale sempre o mesmo: abaixo de 4, céu fechado
export const isBadSky = (score: number) => score < FAIR_SCORE;

// Sem vaga e sem reserva, o aviso só frustraria: ele espera alguém desistir
export const shouldTell = (watch: { score: number; hasBooking: boolean; freeSeats: number }) =>
  !isBadSky(watch.score) && (watch.hasBooking || watch.freeSeats > 0);
