/*
 * QUEM ENTROU
 * O login mora em um cookie que o JavaScript não consegue ler. Para não perguntar ao servidor em toda
 * visita, o navegador guarda só um lembrete de que alguém entrou aqui. Ele não dá acesso a nada:
 * quem decide é sempre o servidor.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import {
  activateTwoFactor,
  confirmEmail,
  enterDemo,
  getMe,
  removeTwoFactor,
  resetPassword,
  signIn,
  signOut,
  signUp,
  verifyCode,
} from "../services/account";
import type { Person } from "../services/types";

const REMINDER = "trilha:entrou";
const ME = ["me"];
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

function remember(signedIn: boolean) {
  // Com o armazenamento bloqueado, o login funciona: só o menu não mostra o nome ao recarregar
  try {
    if (signedIn) localStorage.setItem(REMINDER, "1");
    else localStorage.removeItem(REMINDER);
  } catch {
    /* sem lembrete */
  }
  listeners.forEach((listener) => listener());
}

function readReminder(): boolean {
  try {
    return localStorage.getItem(REMINDER) === "1";
  } catch {
    return false;
  }
}

// always: pergunta mesmo sem o lembrete. É para as páginas que só existem para quem entrou
export function useMe({ always = false } = {}) {
  // Na página gerada na publicação ainda não há visitante
  const reminded = useSyncExternalStore(subscribe, readReminder, () => false);
  return useQuery({
    queryKey: ME,
    queryFn: async () => {
      const me = await getMe();
      remember(me !== null);
      return me;
    },
    enabled: always || reminded,
  });
}

// Para tudo que devolve a pessoa atualizada. null: ainda falta o código do celular
function useEnter<T, R extends Person | null>(enter: (data: T) => Promise<R>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: enter,
    onSuccess: (person) => {
      if (!person) return;
      queryClient.setQueryData(ME, person);
      remember(true);
    },
  });
}

export const useSignIn = () => useEnter(signIn);
export const useVerifyCode = () => useEnter(verifyCode);
export const useEnterDemo = () => useEnter(enterDemo);
export const useSignUp = () => useEnter(signUp);
export const useActivateTwoFactor = () => useEnter(activateTwoFactor);
export const useRemoveTwoFactor = () => useEnter(removeTwoFactor);

// Trocar a senha também desconecta: o servidor fecha todas as entradas
function useLeave<T>(leave: (data: T) => Promise<void>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: leave,
    onSuccess: () => {
      queryClient.setQueryData(ME, null);
      remember(false);
    },
  });
}

export const useSignOut = () => useLeave<void>(signOut);
export const useResetPassword = () => useLeave(resetPassword);

export function useConfirmEmail() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: confirmEmail,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ME }),
  });
}
