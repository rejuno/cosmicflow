/*
 * MOLDURA DO COSMICDAY, o painel de onde o projeto nasceu
 * Cabeçalho e fundo (que troca com o tema) ficam fixos.
 * O <Outlet /> é o "miolo": ali aparece a página do endereço atual.
 */
import { Outlet } from "react-router";
import Header from "../components/Header/Header";

// As fontes do CosmicDay ficam só nele: no index.css, atrasavam também as páginas da Trilha Celeste
export const links = () => [
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Cinzel:wght@400..900&family=Cormorant:ital,wght@0,300..700;1,300..700&display=swap",
  },
];

export default function RootLayout() {
  return (
    // O fundo vem do tailwind.config.js, e não de style={{ }}: a CSP recusa style escrito no HTML pronto
    <div className="min-h-screen bg-sky-light bg-cover bg-center transition-all duration-700 ease-in-out dark:bg-sky-dark">
      <Header />
      <main>
        <Outlet />
      </main>
    </div>
  );
}
