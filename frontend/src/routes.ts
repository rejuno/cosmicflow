/*
 * MAPA DE ROTAS: todos os endereços do site num lugar só.
 * Para criar uma página nova: acrescente uma linha aqui e o endereço dela em
 * react-router.config.ts, para ela já sair pronta na publicação.
 */
import { index, layout, route } from "@react-router/dev/routes";
import type { RouteConfig } from "@react-router/dev/routes";

export default [
  layout("layouts/RootLayout.tsx", [
    // index: a página do próprio "/", ou seja, o dashboard
    index("Dashboard.tsx"),
    // "*": qualquer endereço que não bateu com nenhum acima → 404
    route("*", "pages/NotFound/index.tsx"),
  ]),
] satisfies RouteConfig;
