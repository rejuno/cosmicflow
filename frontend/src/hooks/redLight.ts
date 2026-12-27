// A LUZ VERMELHA fica ligada neste aparelho até a pessoa desligar. É preferência de tela, não dado
import { useSyncExternalStore } from "react";

const KEY = "trilha.redLight";
const listeners = new Set<() => void>();
let memory = false; // se o navegador não deixar guardar

function isOn(): boolean {
  try {
    return localStorage.getItem(KEY) === "on";
  } catch {
    return memory;
  }
}

function toggle(): void {
  const next = !isOn();
  memory = next;
  try {
    if (next) localStorage.setItem(KEY, "on");
    else localStorage.removeItem(KEY);
  } catch {
    // vale só enquanto a página estiver aberta
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function useRedLight() {
  // Na página gerada na publicação, começa sempre desligada
  const on = useSyncExternalStore(subscribe, isOn, () => false);
  return { on, toggle };
}
