/// <reference types="vitest/config" />
import { existsSync } from "node:fs";
import path from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { reactRouter } from "@react-router/dev/vite";
import vercel from "./vercel.json" with { type: "json" };

// npm run preview mostra o site pronto com as mesmas proteções da Vercel, inclusive a CSP
const headers = Object.fromEntries(
  vercel.headers.flatMap((rule) => rule.headers.map(({ key, value }) => [key, value])),
);

// Cada página pronta é uma pasta com um index.html, e o que não existe recebe o 404.html, como na
// Vercel. Sem isto, o preview entregaria a página inicial em qualquer endereço
const cleanUrls: Plugin = {
  name: "clean-urls",
  configurePreviewServer({ middlewares, config }) {
    const folder = path.resolve(config.root, config.build.outDir);
    middlewares.use((req, _res, next) => {
      const [address = "/"] = (req.url ?? "/").split("?");
      if (!/^\/(v1|api)\//.test(address) && !path.extname(address)) {
        const page = path.posix.join(address, "index.html");
        req.url = existsSync(path.join(folder, page)) ? page : "/404.html";
      }
      next();
    });
  },
};

const API = process.env.API_URL ?? "http://localhost:3000";

export default defineConfig({
  // O React Router monta o site. Os testes montam um componente por vez, então basta o React
  plugins: [process.env.VITEST ? react() : reactRouter(), cleanUrls],
  // O Vite prepara as bibliotecas ao ligar. Sem esta lista, ele só as descobre com o site já aberto,
  // e a primeira abertura do npm run dev falha
  optimizeDeps: { entries: ["src/**/*.tsx", "!src/**/*.test.tsx", "!src/test/**"] },
  // No ar, a Vercel repassa /v1 para o servidor (vercel.json). Aqui, quem repassa é o Vite.
  // Assim o cookie do login é do próprio site
  server: { proxy: { "/v1": API, "/api": API } },
  preview: { headers },
  // Configuração dos testes (Vitest usa o mesmo arquivo do Vite)
  test: {
    // jsdom: um "navegador simulado", com document, window e cliques, sem abrir janela
    environment: "jsdom",
    // Os de e2e/ abrem um navegador de verdade, com o Playwright
    include: ["{src,scripts}/**/*.test.{ts,tsx}"],
    // Roda antes de cada arquivo de teste (src/test/setup.ts)
    setupFiles: ["./src/test/setup.ts"],
    // Endereço falso do backend: o MSW atende tudo que for para ele.
    // Fixo aqui para os testes não dependerem do .env (que não existe no CI).
    env: { VITE_BACKEND_URL: "http://api.test" },
  },
});
