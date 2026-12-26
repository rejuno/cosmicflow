import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getAgenda, getNightOptions, getOverview, getTeam, openNights } from "../services/agenda";
import type { Person } from "../services/types";

// Sem o código do celular, o servidor recusaria. Na demonstração, ele não é pedido
export const runsAgency = (me: Person) =>
  me.role === "owner" && (me.twoFactor || me.demoUntil !== null);

// O id de quem entrou faz parte da chave: cada demonstração tem a própria agenda
const keyOf = (me: Person) => ["agenda", me.id];
const FRESH = 60 * 1000; // uma reserva nova aparece em no máximo 1 minuto

export function useOverviewQuery(me: Person) {
  return useQuery({
    queryKey: [...keyOf(me), "overview"],
    queryFn: getOverview,
    enabled: runsAgency(me),
    staleTime: FRESH,
  });
}

export function useTeamQuery(me: Person) {
  return useQuery({ queryKey: ["team", me.id], queryFn: getTeam, enabled: runsAgency(me) });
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

export function useOpenNights(me: Person) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: openNights,
    // Também quando dá errado: a tela podia estar desatualizada
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: keyOf(me) });
      queryClient.invalidateQueries({ queryKey: ["nights"] }); // as noites do site
    },
  });
}
