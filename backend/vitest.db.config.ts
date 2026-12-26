import { defineConfig } from "vitest/config";

// Testes com um PostgreSQL de verdade: npm run test:db
export default defineConfig({
  test: {
    include: ["tests/db/**/*.test.ts"],
    globalSetup: "tests/db/setup.ts",
    fileParallelism: false, // todos usam o mesmo banco
    silent: "passed-only", // cada pedido escreve uma linha: só mostra a dos testes que falham
  },
});
