// A fila das chegadas na tela. Cada pessoa tem a sua: trocar de conta não mistura
import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { openArrivals, type Arrivals } from "../lib/arrivals";
import { markInField } from "../services/guide";
import type { Person } from "../services/types";
import { keyOf } from "./agenda";
import { nightKey } from "./guide";

const RETRY = 20 * 1000;
const opened = new Map<string, Arrivals>();

function arrivalsOf({ id }: Person): Arrivals {
  let arrivals = opened.get(id);
  if (!arrivals) opened.set(id, (arrivals = openArrivals(`trilha.arrivals.${id}`)));
  return arrivals;
}

export function useArrivals(me: Person) {
  const queryClient = useQueryClient();
  const arrivals = arrivalsOf(me);
  const state = useSyncExternalStore(arrivals.subscribe, arrivals.get, arrivals.get);

  const send = useCallback(async () => {
    if (arrivals.get().queue.length === 0) return;
    await arrivals.send(async ({ bookingId, attendance }) => {
      const night = await markInField(bookingId, attendance);
      // Uma busca que começou antes traria a noite de antes da marca
      await queryClient.cancelQueries({ queryKey: nightKey(me, night.id) });
      queryClient.setQueryData(nightKey(me, night.id), night);
    });
    if (arrivals.get().queue.length === 0) queryClient.invalidateQueries({ queryKey: keyOf(me) });
  }, [arrivals, me, queryClient]);

  const mark = (bookingId: string, attendance: "came" | "missed") => {
    arrivals.mark(bookingId, attendance);
    void send();
  };
  return { ...state, mark, send };
}

// Em um lugar só, na moldura: tenta ao abrir, quando o sinal volta e de tempos em tempos
export function useSendArrivals(me: Person) {
  const { queue, problem, send } = useArrivals(me);
  const waiting = queue.length > 0;
  useEffect(() => {
    if (!waiting) return;
    const retry = () => void send();
    retry();
    const timer = setInterval(retry, RETRY);
    window.addEventListener("online", retry);
    document.addEventListener("visibilitychange", retry);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", retry);
      document.removeEventListener("visibilitychange", retry);
    };
  }, [waiting, send]);
  return { count: queue.length, problem };
}
