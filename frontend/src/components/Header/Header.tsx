import logo from "../../assets/images/logolight.webp";
import logoDark from "../../assets/images/logodark.webp";
import moon from "../../assets/icons/darkmoon.webp";
import sun from "../../assets/icons/lightsun.webp";
import { Link } from "react-router";
import { useTheme } from "../../contexts/ThemeContext";

export default function Header() {
  // As duas versões (clara e escura) vão no HTML, e o CSS mostra a do tema escolhido.
  // Assim a página pronta já aparece certa, antes de o JavaScript carregar.
  const { toggleTheme } = useTheme();

  return (
    <header className="flex justify-end items-center w-full pr-12 py-2">
      <div className="flex flex-row w-full pl-12 items-center justify-between 2xl:pl-0 2xl:w-4/5">
        {/* LOGO: leva ao início, de qualquer página */}
        <Link to="/cosmicday" aria-label="Cosmic Flow, página inicial">
          <img src={logo} alt="Logo Cosmic Flow" className="w-40 dark:hidden" />
          <img src={logoDark} alt="Logo Cosmic Flow" className="hidden w-40 dark:block" />
        </Link>

        {/* TEMA + BOTÃO */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Alternar tema"
            className="relative w-24 h-10 rounded-full p-1 bg-white transition-colors duration-300 ease-in-out"
          >
            {/* CÍRCULO DESLIZANTE */}
            <span
              className="absolute top-1 left-1 w-8 h-8 rounded-full flex items-center justify-center
                transition-all duration-300 ease-in-out
                translate-x-0 bg-primary dark:translate-x-14 dark:bg-light"
            >
              <img src={sun} alt="Sol" className="w-4 h-4 rotate-180 scale-110 dark:hidden" />
              <img src={moon} alt="Lua" className="hidden w-4 h-4 dark:block" />
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
