import path from "node:path";
import type { Config } from "@react-router/dev/config";
import { prepareStaticPages } from "./scripts/static-pages.ts";
import { TOURS } from "./src/content/tours.ts";

export default {
  appDirectory: "src",
  buildDirectory: "dist",
  // Sem servidor próprio: a publicação gera arquivos prontos, e a Vercel só entrega
  ssr: false,
  // Páginas geradas na publicação. Endereço novo do site público entra aqui
  prerender: [
    "/",
    "/trilha-celeste",
    "/trilha-celeste/passeios",
    "/trilha-celeste/entrar",
    "/trilha-celeste/criar-conta",
    "/trilha-celeste/esqueci-a-senha",
    "/trilha-celeste/nova-senha",
    "/trilha-celeste/confirmar-email",
    "/trilha-celeste/remarcar",
    "/trilha-celeste/conta",
    "/trilha-celeste/conta/viagens",
    "/trilha-celeste/conta/viagem",
    "/trilha-celeste/conta/mensagens",
    "/trilha-celeste/conta/agenda",
    "/trilha-celeste/conta/noite",
    "/trilha-celeste/conta/reservas",
    "/trilha-celeste/conta/clientes",
    "/trilha-celeste/conta/cliente",
    "/trilha-celeste/conta/financeiro",
    "/trilha-celeste/conta/passeios",
    "/trilha-celeste/conta/equipe",
    "/trilha-celeste/conta/ceu",
    "/trilha-celeste/conta/atividades",
    "/trilha-celeste/conta/noites-feitas",
    "/trilha-celeste/conta/folgas",
    "/trilha-celeste/conta/dados",
    "/trilha-celeste/reservar",
    "/trilha-celeste/comprovante",
    ...TOURS.map(({ slug }) => `/trilha-celeste/passeios/${slug}`),
  ],
  async buildEnd({ reactRouterConfig }) {
    await prepareStaticPages(path.join(reactRouterConfig.buildDirectory, "client"));
  },
} satisfies Config;
