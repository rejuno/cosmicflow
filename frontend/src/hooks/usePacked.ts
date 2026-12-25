/*
 * O QUE JÁ ESTÁ SEPARADO PARA A VIAGEM. É só um lembrete da pessoa: fica neste navegador,
 * e o servidor nem fica sabendo.
 */
import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const packed = new Map<string, string>(); // vale também com o armazenamento bloqueado
const keyOf = (bookingId: string) => `trilha:mala:${bookingId}`;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function read(key: string): string {
  if (!packed.has(key)) {
    let saved = "";
    try {
      saved = localStorage.getItem(key) ?? "";
    } catch {
      /* começa vazio */
    }
    packed.set(key, saved);
  }
  return packed.get(key)!;
}

export function usePacked(bookingId: string) {
  const key = keyOf(bookingId);
  const text = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => "",
  );
  const items = text ? text.split("|") : [];

  function toggle(item: string) {
    const next = items.includes(item) ? items.filter((it) => it !== item) : [...items, item];
    packed.set(key, next.join("|"));
    try {
      localStorage.setItem(key, next.join("|"));
    } catch {
      /* dura até fechar a página */
    }
    listeners.forEach((listener) => listener());
  }

  return { items, toggle };
}
