/*
 * O ROBÔ QUE USA O SITE: abre o Chrome e faz o que uma pessoa faria, com o servidor e o banco de
 * verdade. Tudo separado do desenvolvimento: outras portas e outro banco (trilha_e2e), criado aqui.
 */
import { pathToFileURL } from "node:url";
import { defineConfig, devices } from "@playwright/test";

const SITE = "http://localhost:4273";
const API = "http://localhost:3100";
const DATABASE =
  process.env.E2E_DATABASE_URL ?? "postgresql://trilha:trilha@localhost:5432/trilha_e2e";
const forecast = pathToFileURL("e2e/fixedForecast.ts").href;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // Se só passar na segunda vez, o relatório marca o teste como instável
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: SITE,
    channel: "chrome", // o Chrome já instalado: não baixa outro navegador
    locale: "pt-BR",
    contextOptions: { reducedMotion: "reduce" },
    trace: "retain-on-failure", // a gravação do que deu errado, passo a passo
  },
  projects: [
    { name: "computador", use: { ...devices["Desktop Chrome"], channel: "chrome" } },
    { name: "celular", use: { ...devices["Pixel 7"], channel: "chrome" } },
  ],
  webServer: [
    {
      command: `npx prisma generate && npx prisma migrate deploy && npx prisma db execute --file ../frontend/e2e/cleanUp.sql && node prisma/seed.ts && node --import ${forecast} src/server.ts`,
      cwd: "../backend",
      url: `${API}/health`,
      timeout: 120_000,
      env: {
        PORT: "3100",
        DATABASE_URL: DATABASE,
        BETTER_AUTH_SECRET: "so-para-o-robo-de-testes-com-mais-de-32-letras",
        ALLOWED_ORIGINS: SITE,
        MAILPIT_URL: "",
      },
    },
    {
      command: "npm run build && npm run preview -- --port 4273 --strictPort",
      url: SITE,
      timeout: 180_000,
      env: { VITE_BACKEND_URL: SITE, API_URL: API },
    },
  ],
});
