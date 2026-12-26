import { useQuery } from "@tanstack/react-query";
import { getAgenda, getOverview, getTeam } from "../services/agenda";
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
