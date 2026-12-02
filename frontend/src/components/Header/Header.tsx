import logo from "../../assets/images/logolight.webp";
import logoDark from "../../assets/images/logodark.webp";
import moon from "../../assets/icons/darkmoon.webp";
import sun from "../../assets/icons/lightsun.webp";
import { Link } from "react-router";
import { useTheme } from "../../contexts/ThemeContext";

export default function Header() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <header className="flex justify-end items-center w-full pr-12 py-2">
      <div className="flex flex-row w-full pl-12 items-center justify-between 2xl:pl-0 2xl:w-4/5">
        {/* LOGO: leva ao início, de qualquer página */}
        <Link to="/" aria-label="Cosmic Flow, página inicial">
          <img src={isDark ? logoDark : logo} alt="Logo Cosmic Flow" className="w-40" />
        </Link>

        {/* TEMA + BOTÃO */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Alternar tema"
            className={`relative w-24 h-10 rounded-full p-1
              transition-colors duration-300 ease-in-out
              ${isDark ? "bg-white" : "bg-white"}
            `}
          >
            {/* CÍRCULO DESLIZANTE */}
            <span
              className={`absolute top-1 left-1 w-8 h-8 rounded-full
                flex items-center justify-center
                transition-all duration-300 ease-in-out
                ${isDark ? "translate-x-14 bg-light" : "translate-x-0 bg-primary"}
              `}
            >
              <img
                src={isDark ? moon : sun}
                alt={isDark ? "Lua" : "Sol"}
                className={`
                  w-4 h-4
                  transition-transform duration-500 ease-in-out
                  ${isDark ? "rotate-0 scale-100" : "rotate-180 scale-110"}
                `}
              />
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
