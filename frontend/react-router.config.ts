import path from "node:path";
import type { Config } from "@react-router/dev/config";
import { prepareStaticPages } from "./scripts/static-pages.ts";

export default {
  appDirectory: "src",
  buildDirectory: "dist",
  // Sem servidor próprio: a publicação gera arquivos prontos, e a Vercel só entrega
  ssr: false,
  // Páginas geradas na publicação. Endereço novo do site público entra aqui
  prerender: ["/", "/trilha-celeste", "/trilha-celeste/passeios"],
  async buildEnd({ reactRouterConfig }) {
    await prepareStaticPages(path.join(reactRouterConfig.buildDirectory, "client"));
  },
} satisfies Config;
