// O TRABALHO DO GUIA. As chaves ficam dentro das da agenda: uma mudança atualiza todas as telas dele
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  askSwap,
  getDaysOff,
  getGuideHome,
  getNightsDone,
  markPrep,
  receiveInField,
  refuseSwap,
  sendReport,
  setDayOff,
  withdrawSwap,
} from "../services/guide";
import type { NewReport, NightDetail, PaymentMethod, Person } from "../services/types";
import { FRESH, keyOf } from "./agenda";

const isGuide = (me: Person) => me.role === "guide";
export const nightKey = (me: Person, id: string) => [...keyOf(me), "night", id];

export const useGuideHomeQuery = (me: Person) =>
  useQuery({
    queryKey: [...keyOf(me), "guide"],
    queryFn: getGuideHome,
    enabled: isGuide(me),
    staleTime: FRESH,
  });

export const useNightsDoneQuery = (me: Person) =>
  useQuery({
    queryKey: [...keyOf(me), "nights-done"],
    queryFn: getNightsDone,
    enabled: isGuide(me),
    staleTime: FRESH,
  });

const daysOffKey = (me: Person) => [...keyOf(me), "days-off"];
export const useDaysOffQuery = (me: Person) =>
  useQuery({ queryKey: daysOffKey(me), queryFn: getDaysOff, enabled: isGuide(me) });

export function useDayOff(me: Person) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setDayOff,
    networkMode: "always",
    onSuccess: (days) => queryClient.setQueryData(daysOffKey(me), days),
  });
}

// O servidor devolve a noite como ficou. networkMode: sem sinal, a pessoa vê o erro na hora, em vez
// de um botão esperando para sempre
function useNightAction<T>(me: Person, id: string, action: (data: T) => Promise<NightDetail>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    networkMode: "always",
    onSuccess: (night) => queryClient.setQueryData(nightKey(me, id), night),
    onSettled: () => queryClient.invalidateQueries({ queryKey: keyOf(me) }),
  });
}

export const useMarkPrep = (me: Person, id: string) =>
  useNightAction(me, id, (data: { item: string; done: boolean }) => markPrep(id, data));
export const useSendReport = (me: Person, id: string) =>
  useNightAction(me, id, (data: NewReport) => sendReport(id, data));
export const useAskSwap = (me: Person, id: string) =>
  useNightAction(me, id, (reason: string) => askSwap(id, reason));
export const useWithdrawSwap = (me: Person, id: string) =>
  useNightAction(me, id, () => withdrawSwap(id));
export const useRefuseSwap = (me: Person, id: string) =>
  useNightAction(me, id, () => refuseSwap(id));
export const useReceiveInField = (me: Person, nightId: string) =>
  useNightAction(me, nightId, (data: { bookingId: string; method: PaymentMethod }) =>
    receiveInField(data.bookingId, data.method),
  );
