/*
 * RENDER COM OS "FORNECEDORES" DO APP
 * Os componentes precisam do TanStack Query e do tema para funcionar,
 * como no main.tsx. Este helper monta tudo isso em volta do componente testado.
 */
import type { ReactElement } from "react";
import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ThemeProvider from "../contexts/ThemeProvider";

export function renderWithProviders(ui: ReactElement) {
  // Um cache NOVO por teste: um teste nunca recebe dados guardados por outro.
  // retry: false → um erro aparece na hora, sem esperar a nova tentativa automática.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>{ui}</ThemeProvider>
    </QueryClientProvider>,
  );
}
