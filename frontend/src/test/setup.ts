/*
 * PREPARAÇÃO DOS TESTES: roda antes de cada arquivo de teste.
 */
import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// jest-dom (import acima) ensina ao expect frases de navegador:
// toBeInTheDocument(), toBeDisabled(), toHaveTextContent()...

// Depois de cada teste, desmonta o que foi desenhado.
// Assim um teste nunca "enxerga" a tela que o anterior deixou.
afterEach(() => {
  cleanup();
});
