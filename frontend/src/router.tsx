/*
 * MAPA DE ROTAS: todos os endereços do site num lugar só.
 * Para criar uma página nova (ex.: /demo na melhoria 12), é só adicionar um item em children.
 */
import { createBrowserRouter } from "react-router";
import type { RouteObject } from "react-router";
import RootLayout from "./layouts/RootLayout";
import Dashboard from "./Dashboard";
import NotFound from "./pages/NotFound";
import RouteError from "./pages/RouteError";

// A lista de rotas fica separada do roteador: o site usa com o navegador de verdade,
// e os testes usam a MESMA lista com um roteador "de memória" (router.test.tsx).
export const routes: RouteObject[] = [
  {
    path: "/",
    element: <RootLayout />,
    // Erro inesperado em qualquer página → tela de "algo deu errado"
    errorElement: <RouteError />,
    children: [
      // index: a página do próprio "/", ou seja, o dashboard
      { index: true, element: <Dashboard /> },
      // "*": qualquer endereço que não bateu com nenhum acima → 404
      { path: "*", element: <NotFound /> },
    ],
  },
];

export const router = createBrowserRouter(routes);
