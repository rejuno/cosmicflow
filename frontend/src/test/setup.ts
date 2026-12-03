/*
 * PREPARAÇÃO DOS TESTES: roda antes de cada arquivo de teste.
 */
import "@testing-library/jest-dom/vitest";
import { afterAll, afterEach, beforeAll } from "vitest";
import { cleanup } from "@testing-library/react";
import { server } from "./server";

// jest-dom (import acima) ensina ao expect frases de navegador:
// toBeInTheDocument(), toBeDisabled(), toHaveTextContent()...

// Liga o backend de mentira. onUnhandledFrame: "error" → se o componente chamar
// uma rota que o teste não previu, o teste falha (em vez de tentar a internet).
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));

afterEach(() => {
  // Desmonta o que foi desenhado: um teste nunca "enxerga" a tela do anterior
  cleanup();
  // Esquece as respostas combinadas no teste que acabou
  server.resetHandlers();
});

afterAll(() => server.close());
