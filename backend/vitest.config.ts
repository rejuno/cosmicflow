import { defineConfig } from "vitest/config";

// Testes rápidos: sem banco e sem internet
export default defineConfig({
  test: { include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"] },
});
