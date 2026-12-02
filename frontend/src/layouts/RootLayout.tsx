/*
 * MOLDURA DE TODAS AS PÁGINAS
 * Cabeçalho e fundo (que troca com o tema) ficam fixos.
 * O <Outlet /> é o "miolo": ali aparece a página do endereço atual.
 */
import { Outlet } from "react-router";
import Header from "../components/Header/Header";
import { useTheme } from "../contexts/ThemeContext";
import fundoLight from "../assets/images/fundolightmode.webp";
import fundoDark from "../assets/images/fundodarkmode.webp";

export default function RootLayout() {
  const { isDark } = useTheme();

  return (
    <div
      className="min-h-screen bg-cover bg-center transition-all duration-700 ease-in-out"
      style={{ backgroundImage: `url(${isDark ? fundoDark : fundoLight})` }}
    >
      <Header />
      <main>
        <Outlet />
      </main>
    </div>
  );
}
