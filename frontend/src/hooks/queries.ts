/*
 * HOOKS DE CONSULTA: um por rota do backend.
 * Cada um diz QUAL dado quer (a chave) e COMO buscar (a função do services/).
 * O TanStack Query cuida do resto: cache, carregando, erro e nova tentativa.
 */
import { useQueries, useQuery } from "@tanstack/react-query";
import { addDays } from "../lib/format";
import {
  getApod,
  getAstronaut,
  getMoon,
  getNextNights,
  getSkyChart,
  getSkyScore,
  getTours,
} from "../services/api";
import { getMyNights, getMyTours } from "../services/bookings";
import type { Language } from "../services/types";
import { useMe } from "./session";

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

/* TRILHA CELESTE */

type Place = { latitude: number; longitude: number };

const skyScoreQuery = ({ latitude, longitude }: Place, date?: string) => ({
  queryKey: ["sky-score", latitude, longitude, date ?? "today"],
  queryFn: () => getSkyScore(latitude, longitude, date),
  staleTime: 30 * 60 * 1000, // a previsão muda poucas vezes por dia
});

export function useSkyScoreQuery(place: Place, date?: string) {
  return useQuery(skyScoreQuery(place, date));
}

// As noites depois de hoje. Só busca quando a pessoa abre o painel (today chega preenchido)
export function useNextSkyScores(place: Place, today: string | undefined, nights: number) {
  return useQueries({
    queries: today
      ? Array.from({ length: nights }, (_, i) => skyScoreQuery(place, addDays(today, i + 1)))
      : [],
  });
}

// Na demonstração, a pessoa vê os dados da cópia dela. O prazo identifica a cópia na chave.
// Se há um lembrete de login, espera saber quem é: assim uma noite não troca de id no meio da escolha
function useCopy() {
  const { data: me, isLoading } = useMe();
  return { copy: me?.demoUntil ?? "main", enabled: !isLoading };
}

export function useToursQuery() {
  const { copy, enabled } = useCopy();
  const queryFn = copy === "main" ? getTours : getMyTours;
  return useQuery({ queryKey: ["tours", copy], queryFn, enabled });
}

export function useNextNightsQuery() {
  const { copy, enabled } = useCopy();
  const queryFn = copy === "main" ? getNextNights : getMyNights;
  return useQuery({ queryKey: ["nights", copy], queryFn, enabled });
}
