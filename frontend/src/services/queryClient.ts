/*
 * CONFIGURAÇÃO DO TANSTACK QUERY
 * O QueryClient é o "almoxarifado" de dados do backend: guarda cada resposta
 * numa prateleira identificada pela chave (ex.: ["apod", "pt", "2010-03-03"]).
 */
import { QueryClient } from "@tanstack/react-query";
import { ApiError } from "./api";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Por 5 minutos o dado é considerado "fresco": não busca de novo
      staleTime: 5 * 60 * 1000,
      // Voltar para a aba não precisa buscar tudo de novo
      refetchOnWindowFocus: false,
      // Erro 4xx (pedido inválido) não melhora tentando de novo.
      // Erro 5xx ou de rede: tenta mais 1 vez sozinho.
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status < 500) return false;
        return failureCount < 1;
      },
    },
  },
});
