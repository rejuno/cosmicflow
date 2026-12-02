/*
 * HOOKS DE CONSULTA: um por rota do backend.
 * Cada um diz QUAL dado quer (a chave) e COMO buscar (a função do services/).
 * O TanStack Query cuida do resto: cache, carregando, erro e nova tentativa.
 */
import { useQuery } from "@tanstack/react-query";
import { getApod, getAstronaut, getMoon, getSkyChart } from "../services/api";
import type { Language } from "../services/types";

// APOD de hoje (sem date) ou de um dia do calendário.
// Passe date = null para não buscar nada (calendário sem dia escolhido).
export function useApodQuery(language: Language, date?: string | null) {
  return useQuery({
    queryKey: ["apod", language, date ?? "today"],
    queryFn: () => getApod(language, date ?? undefined),
    enabled: date !== null,
    // O APOD de um dia passado nunca muda: pode ficar guardado para sempre
    staleTime: date ? Infinity : undefined,
  });
}

export function useMoonQuery() {
  return useQuery({ queryKey: ["moon"], queryFn: getMoon });
}

export function useAstronautQuery() {
  return useQuery({ queryKey: ["astronaut"], queryFn: getAstronaut });
}

// Só busca depois que o navegador informar a localização
export function useSkyChartQuery(coords: { lat: number; lon: number } | null) {
  return useQuery({
    queryKey: ["sky", coords?.lat, coords?.lon],
    queryFn: () => getSkyChart(coords!.lat, coords!.lon),
    enabled: coords !== null,
  });
}
