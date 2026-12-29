import path from "node:path";
import type { Config } from "@react-router/dev/config";
import { prepareStaticPages } from "./scripts/static-pages.ts";
import { writeSearchFiles } from "./scripts/search-files.ts";
import { TOURS } from "./src/content/tours.ts";
import { PUBLIC_PAGES, SITE } from "./src/lib/language.ts";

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
    ...publicPages,
    "/cosmicday",
    "/entrar",
    "/criar-conta",
    "/esqueci-a-senha",
    "/nova-senha",
    "/confirmar-email",
    "/remarcar",
    "/conta",
    "/conta/viagens",
    "/conta/viagem",
    "/conta/mensagens",
    "/conta/agenda",
    "/conta/noite",
    "/conta/reservas",
    "/conta/clientes",
    "/conta/cliente",
    "/conta/financeiro",
    "/conta/passeios",
    "/conta/equipe",
    "/conta/ceu",
    "/conta/atividades",
    "/conta/noites-feitas",
    "/conta/folgas",
    "/conta/dados",
    "/reservar",
    "/comprovante",
  ],
  async buildEnd({ reactRouterConfig }) {
    const client = path.join(reactRouterConfig.buildDirectory, "client");
    await prepareStaticPages(client);
    await writeSearchFiles(client, SITE, publicPages);
  },
} satisfies Config;
