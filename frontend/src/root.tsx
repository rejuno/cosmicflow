/*
 * RAIZ DO SITE: o que toda página tem em volta.
 * Layout escreve o HTML (era o index.html) e App liga o cache e o tema (era o main.tsx).
 */
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { Links, Meta, Outlet, Scripts, useLocation, useMatches } from "react-router";
import type { ReactNode } from "react";
import icon from "./assets/icons/darkmoon.webp";
import ThemeProvider from "./contexts/ThemeProvider";
import { languageOf } from "./lib/language";
import { queryClient } from "./services/queryClient";
import "./index.css";

export { default as ErrorBoundary } from "./pages/RouteError";

export const meta = () => [{ title: "Trilha Celeste" }];

export const links = () => [{ rel: "icon", type: "image/webp", href: icon }];

export function Layout({ children }: { children: ReactNode }) {
  // Cada parte do site diz o seu idioma em "handle". O CosmicDay se adapta ao de quem visita
  const handle = useMatches()
    .map(({ handle }) => (handle as { lang?: string } | undefined)?.lang)
    .find(Boolean);
  // O site público da Trilha Celeste existe também em inglês, e quem diz é o endereço
  const lang = languageOf(useLocation().pathname) === "en" ? "en" : handle;

  return (
    // suppressHydrationWarning: o theme.js pode pôr a classe "dark" aqui antes de o React começar
    <html lang={lang ?? "en"} suppressHydrationWarning>
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        {/* Vem antes de tudo, para a página já nascer no tema escolhido, sem piscar */}
        <script src="/theme.js" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

// Aparece só enquanto o JavaScript carrega em um endereço sem página pronta (a 404)
export function HydrateFallback() {
  return <div className="min-h-screen" />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <Outlet />
      </ThemeProvider>
      {/* Painel para ver o cache; só aparece em desenvolvimento */}
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
