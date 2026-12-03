/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Configuração dos testes (Vitest usa o mesmo arquivo do Vite)
  test: {
    // jsdom: um "navegador simulado", com document, window e cliques, sem abrir janela
    environment: "jsdom",
    // Roda antes de cada arquivo de teste (src/test/setup.ts)
    setupFiles: ["./src/test/setup.ts"],
    // Endereço falso do backend: o MSW atende tudo que for para ele.
    // Fixo aqui para os testes não dependerem do .env (que não existe no CI).
    env: { VITE_BACKEND_URL: "http://api.test" },
  },
});
