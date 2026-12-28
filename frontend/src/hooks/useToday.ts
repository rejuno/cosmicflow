/*
 * O RELÓGIO DE QUEM VISITA. Na página pronta não existe "hoje" (ela foi gerada dias antes): por isso
 * o valor é null até o React assumir a tela.
 */
import { useSyncExternalStore } from "react";
import { todayInBrasilia } from "../lib/format";

const MINUTE = 60_000;

function everyMinute(onChange: () => void) {
  const timer = setInterval(onChange, MINUTE / 2);
  return () => clearInterval(timer);
}

export const useToday = () => useSyncExternalStore(everyMinute, todayInBrasilia, () => null);

// O instante, sem os segundos: a tela só muda uma vez por minuto
const thisMinute = () => Math.floor(Date.now() / MINUTE) * MINUTE;
export const useMinute = () => useSyncExternalStore(everyMinute, thisMinute, () => null);
