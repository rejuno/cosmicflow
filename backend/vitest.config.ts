import { defineConfig } from "vitest/config";

// Testes rápidos: sem banco e sem internet
export default defineConfig({
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    testTimeout: 20_000, // o primeiro teste de alguns arquivos carrega o servidor inteiro
    silent: "passed-only", // cada pedido escreve uma linha: só mostra a dos testes que falham
  },
});
