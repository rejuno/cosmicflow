import path from "node:path";
import type { Config } from "@react-router/dev/config";
import { prepareStaticPages } from "./scripts/static-pages.ts";
import { TOURS } from "./src/content/tours.ts";
import { PUBLIC_PAGES } from "./src/lib/language.ts";

// As páginas do site público, nos dois idiomas. A de um passeio vira uma por passeio
const publicPages = Object.values(PUBLIC_PAGES)
  .flatMap(({ pt, en }) => [pt, en])
  .flatMap((address) =>
    address.includes(":slug") ? TOURS.map(({ slug }) => address.replace(":slug", slug)) : [address],
  );

export default {
  appDirectory: "src",
  buildDirectory: "dist",
  // Sem servidor próprio: a publicação gera arquivos prontos, e a Vercel só entrega
  ssr: false,
  // Páginas geradas na publicação. Endereço novo do site público entra aqui
  prerender: [
    "/",
    ...publicPages,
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
  ],
  async buildEnd({ reactRouterConfig }) {
    await prepareStaticPages(path.join(reactRouterConfig.buildDirectory, "client"));
  },
} satisfies Config;
