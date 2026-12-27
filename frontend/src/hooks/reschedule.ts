import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError } from "../services/api";
import {
  answerLink,
  answerOffer,
  cancelNight,
  getNightTargets,
  getOffer,
  openLink,
} from "../services/reschedule";
import type { NightCancel, OfferAnswer, Person } from "../services/types";
import { keyOf, runsAgency, useOfficeAction } from "./agenda";
import { bookingsKey } from "./bookings";
import { messagesKey } from "./messages";

/* A AGÊNCIA */

export const useNightTargetsQuery = (me: Person, id: string) =>
  useQuery({
    queryKey: [...keyOf(me), "targets", id],
    queryFn: () => getNightTargets(id),
    enabled: runsAgency(me),
    staleTime: 0, // as vagas mudam: cada vez que a janela abre, pergunta de novo
  });

export const useCancelNight = (me: Person, id: string) =>
  useOfficeAction(me, (data: NightCancel) => cancelNight(id, data));

/* O CLIENTE */

// 4xx: o link acabou ou já foi usado. Perguntar de novo não muda a resposta
const retry = (count: number, error: Error) =>
  !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2;

export const useOfferQuery = (me: Person, id: string) =>
  useQuery({
    queryKey: [...bookingsKey(me), id, "offer"],
    queryFn: () => getOffer(id),
    staleTime: 0,
    retry,
  });

export function useAnswerOffer(me: Person, id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: OfferAnswer) => answerOffer(id, data),
    // Respondida, a proposta não existe mais: perguntar por ela mostraria um erro por um instante
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nights"] });
      queryClient.invalidateQueries({ queryKey: messagesKey(me) });
      return queryClient.invalidateQueries({
        queryKey: bookingsKey(me),
        predicate: ({ queryKey }) => queryKey.at(-1) !== "offer",
      });
    },
    // A vaga pode ter acabado, ou a resposta já ter sido dada em outro lugar
    onError: () => queryClient.invalidateQueries({ queryKey: bookingsKey(me) }),
  });
}

export const useLinkQuery = (code: string | null) =>
  useQuery({
    queryKey: ["reschedule-link", code],
    queryFn: () => openLink(code ?? ""),
    enabled: Boolean(code),
    staleTime: Infinity, // depois da resposta, o link não abre mais: não perguntar de novo
    retry,
  });

export function useAnswerLink(code: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: OfferAnswer) => answerLink(code, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["nights"] });
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
    // Uma noite que lotou sai da lista
    onError: () => queryClient.invalidateQueries({ queryKey: ["reschedule-link", code] }),
  });
}
