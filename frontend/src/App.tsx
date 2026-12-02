import Dashboard from "./Dashboard";
import Header from "./components/Header/Header";
import { useTheme } from "./contexts/ThemeContext";
import fundoLight from "./assets/images/fundolightmode.webp";
import fundoDark from "./assets/images/fundodarkmode.webp";

// Componente raiz: troca o fundo conforme o tema
export default function App() {
  const { isDark } = useTheme();

  return (
    <div
      className="min-h-screen bg-cover bg-center transition-all duration-700 ease-in-out"
      style={{ backgroundImage: `url(${isDark ? fundoDark : fundoLight})` }}
    >
      <Header />
      <Dashboard />
    </div>
  );
}
