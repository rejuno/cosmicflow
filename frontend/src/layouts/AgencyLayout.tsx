/*
 * MOLDURA DAS PÁGINAS DA TRILHA CELESTE: cabeçalho, céu 3D ao fundo e o miolo da página atual.
 * O CosmicDay continua com a dele (RootLayout) até a Trilha Celeste passar para o "/".
 */
import { useEffect, useRef } from "react";
import { Outlet, ScrollRestoration } from "react-router";
import Header from "../components/agency/Header";
import Intro from "../components/agency/Intro";
import { COMMON } from "../content/texts/common";
import { useTexts } from "../hooks/useSite";
import "../styles/agency.css";

// O <html> desta parte do site é em português, menos nos endereços em inglês (veja root.tsx)
export const handle = { lang: "pt-BR" };

export const links = () => [
  { rel: "icon", type: "image/svg+xml", href: "/agency/favicon.svg" },
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" as const },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,600;0,700;1,500;1,600&family=Manrope:wght@400;500;600;700&display=swap",
  },
];

export default function AgencyLayout() {
  const t = useTexts(COMMON);
  const root = useRef<HTMLDivElement>(null);

  // O céu é um extra: carrega depois da página, e sem ele fica o fundo escuro
  useEffect(() => {
    let active = true;
    let stop: (() => void) | undefined;
    import("../scenes/sky")
      .then(({ startSky }) => {
        if (active && root.current) stop = startSky(root.current);
      })
      .catch((error) => console.warn("Céu 3D desligado:", error));
    return () => {
      active = false;
      stop?.();
    };
  }, []);

  return (
    <div ref={root} className="trilha">
      <a
        href="#conteudo"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-star focus:px-4 focus:py-2 focus:!text-night"
      >
        {t.skip}
      </a>
      <Intro />
      <Header />
      <main id="conteudo" tabIndex={-1} className="outline-none">
        <Outlet />
      </main>
      {/* Página nova começa do alto; voltar devolve a pessoa ao ponto em que estava */}
      <ScrollRestoration />
    </div>
  );
}
