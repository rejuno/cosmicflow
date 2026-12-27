import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  changeAlertEmail,
  changeLimit,
  checkSky,
  getSkyOffice,
  getWatches,
  setWatch,
} from "../services/sky";
import type { Person } from "../services/types";
import { FRESH, keyOf, runsAgency, useOfficeAction } from "./agenda";

/* O CLIENTE */

const watchesKey = (me?: Person | null) => ["watches", me?.id];

// Só clientes pedem o aviso: para a equipe, o servidor responderia 403
export function useWatchesQuery(me?: Person | null) {
  return useQuery({
    queryKey: watchesKey(me),
    queryFn: getWatches,
    enabled: me?.role === "customer",
  });
}

export function useWatch(me?: Person | null) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setWatch,
    onSuccess: (watches) => queryClient.setQueryData(watchesKey(me), watches),
    // A tela podia estar desatualizada: a nota pode ter mudado
    onError: () => {
      queryClient.invalidateQueries({ queryKey: watchesKey(me) });
      queryClient.invalidateQueries({ queryKey: ["nights"] });
    },
  });
}

/* A DONA */

export function useSkyOfficeQuery(me: Person) {
  return useQuery({
    queryKey: [...keyOf(me), "sky"],
    queryFn: getSkyOffice,
    enabled: runsAgency(me),
    staleTime: FRESH,
  });
}

export const useCheckSky = (me: Person) => useOfficeAction(me, checkSky);
export const useChangeLimit = (me: Person) => useOfficeAction(me, changeLimit);
export const useChangeAlertEmail = (me: Person) => useOfficeAction(me, changeAlertEmail);
