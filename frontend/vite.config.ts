/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { reactRouter } from "@react-router/dev/vite";

export default defineConfig({
  // O React Router monta o site. Os testes montam um componente por vez, então basta o React
  plugins: [process.env.VITEST ? react() : reactRouter()],
  // O Vite prepara as bibliotecas ao ligar. Sem esta lista, ele só as descobre com o site já aberto,
  // e a primeira abertura do npm run dev falha
  optimizeDeps: { entries: ["src/**/*.tsx", "!src/**/*.test.tsx", "!src/test/**"] },
  // No ar, a Vercel repassa /v1 para o servidor (vercel.json). Aqui, quem repassa é o Vite.
  // Assim o cookie do login é do próprio site
  server: { proxy: { "/v1": "http://localhost:3000" } },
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
