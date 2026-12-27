import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  changeAccess,
  changeNight,
  changeTour,
  getActivities,
  getAgenda,
  getAgendaNight,
  getNightOptions,
  getOfficeTours,
  getOverview,
  getTeam,
  inviteAgain,
  inviteGuide,
  openNights,
} from "../services/agenda";
import type { NightChange, Person, TourChange } from "../services/types";

// Sem o código do celular, o servidor recusaria. Na demonstração, ele não é pedido
export const runsAgency = (me: Person) =>
  me.role === "owner" && (me.twoFactor || me.demoUntil !== null);

// Quem trabalha na agência. Cada um vê só o que o servidor deixar
export const worksHere = (me: Person) => me.role === "guide" || runsAgency(me);

// O id de quem entrou faz parte da chave: cada demonstração tem a própria agenda
export const keyOf = (me: Person) => ["agenda", me.id];
export const FRESH = 60 * 1000; // uma reserva nova aparece em no máximo 1 minuto

export function useOverviewQuery(me: Person) {
  return useQuery({
    queryKey: [...keyOf(me), "overview"],
    queryFn: getOverview,
    enabled: runsAgency(me),
    staleTime: FRESH,
  });
}

export function useTeamQuery(me: Person) {
  return useQuery({
    queryKey: [...keyOf(me), "team"],
    queryFn: getTeam,
    enabled: runsAgency(me),
  });
}

export function useActivitiesQuery(me: Person, page: number) {
  return useQuery({
    queryKey: [...keyOf(me), "activities", page],
    queryFn: () => getActivities(page),
    enabled: runsAgency(me),
    placeholderData: keepPreviousData, // trocar de página não apaga a lista
  });
}

export function useAgendaQuery(me: Person, month: string) {
  return useQuery({
    queryKey: [...keyOf(me), month],
    queryFn: () => getAgenda(month),
    enabled: runsAgency(me),
    staleTime: FRESH,
  });
}

export function useNightOptionsQuery(me: Person) {
  return useQuery({
    queryKey: [...keyOf(me), "options"],
    queryFn: getNightOptions,
    enabled: runsAgency(me),
  });
}

export function useAgendaNightQuery(me: Person, id: string) {
  return useQuery({
    queryKey: [...keyOf(me), "night", id],
    queryFn: () => getAgendaNight(id),
    enabled: worksHere(me) && Boolean(id),
    staleTime: FRESH,
    // Em campo o sinal some: a noite aberta uma vez continua à mão até o celular recarregar a página
    gcTime: 12 * 60 * 60 * 1000,
  });
}

export function useOfficeToursQuery(me: Person) {
  return useQuery({
    queryKey: [...keyOf(me), "tours"],
    queryFn: getOfficeTours,
    enabled: runsAgency(me),
  });
}

// Toda mudança da dona aparece nas telas dela e no site
export function useOfficeAction<T, R>(me: Person, action: (data: T) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    // Também quando dá errado: a tela podia estar desatualizada
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: keyOf(me) });
      queryClient.invalidateQueries({ queryKey: ["nights"] });
      queryClient.invalidateQueries({ queryKey: ["tours"] });
    },
  });
}

export const useOpenNights = (me: Person) => useOfficeAction(me, openNights);

export const useChangeNight = (me: Person, id: string) =>
  useOfficeAction(me, (data: NightChange) => changeNight(id, data));

export const useChangeTour = (me: Person, slug: string) =>
  useOfficeAction(me, (data: TourChange) => changeTour(slug, data));

export const useInviteGuide = (me: Person) => useOfficeAction(me, inviteGuide);
export const useInviteAgain = (me: Person) => useOfficeAction(me, inviteAgain);
export const useChangeAccess = (me: Person) => useOfficeAction(me, changeAccess);
