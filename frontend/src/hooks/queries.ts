/*
 * HOOKS DE CONSULTA: um por rota do backend.
 * Cada um diz QUAL dado quer (a chave) e COMO buscar (a função do services/).
 * O TanStack Query cuida do resto: cache, carregando, erro e nova tentativa.
 */
import { useQueries, useQuery } from "@tanstack/react-query";
import { toursIn } from "../content/tours";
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
import type { Language, Night, Tour } from "../services/types";
import { useMe } from "./session";
import { useSiteLanguage } from "./useSite";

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

// A semana de um lugar: hoje e as 6 noites seguintes, conforme chegam
export function useSkyWeek(place: Place) {
  const today = useSkyScoreQuery(place);
  const next = useNextSkyScores(place, today.data?.date, 6);
  return { today, nights: today.data ? [today.data, ...next.map(({ data }) => data)] : [] };
}

// Na demonstração, a pessoa vê os dados da cópia dela. O prazo identifica a cópia na chave.
// Se há um lembrete de login, espera saber quem é: assim uma noite não troca de id no meio da escolha
function useCopy() {
  const { data: me, isLoading } = useMe();
  return { copy: me?.demoUntil ?? "main", enabled: !isLoading };
}

// O servidor só tem os nomes em português. Nas páginas em inglês, o que for texto é trocado aqui
const english = (slug: string) => toursIn("en").find((tour) => tour.slug === slug);
const toursInEnglish = (tours: Tour[]) =>
  tours.map((tour) => {
    const texts = english(tour.slug);
    if (!texts) return tour;
    const { name, summary, place } = texts;
    return { ...tour, name, summary, place: { name: place.name } };
  });
const nightsInEnglish = (nights: Night[]) =>
  nights.map((night) => {
    const name = english(night.tour.slug)?.name ?? night.tour.name;
    return { ...night, tour: { ...night.tour, name } };
  });

export function useToursQuery() {
  const select = useSiteLanguage() === "en" ? toursInEnglish : undefined;
  const { copy, enabled } = useCopy();
  const queryFn = copy === "main" ? getTours : getMyTours;
  return useQuery({ queryKey: ["tours", copy], queryFn, enabled, select });
}

export function useNextNightsQuery() {
  const select = useSiteLanguage() === "en" ? nightsInEnglish : undefined;
  const { copy, enabled } = useCopy();
  const queryFn = copy === "main" ? getNextNights : getMyNights;
  return useQuery({ queryKey: ["nights", copy], queryFn, enabled, select });
}
