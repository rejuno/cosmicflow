import { useMemo, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { ThemeContext } from "./ThemeContext";

/*
 * Dono único do tema. A escolha mora no navegador (localStorage), que não existe na hora
 * em que a página é gerada. O useSyncExternalStore cuida disso: o HTML pronto sai no tema
 * claro e, no navegador, o React passa para o tema salvo sem acusar diferença.
 */
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const readIsDark = () => localStorage.getItem("theme") === "dark";

function toggleTheme() {
  const isDark = !readIsDark();
  localStorage.setItem("theme", isDark ? "dark" : "light");
  // Os estilos "dark:" do Tailwind olham para esta classe. Na abertura, quem a coloca é o theme.js
  document.documentElement.classList.toggle("dark", isDark);
  listeners.forEach((listener) => listener());
}

export default function ThemeProvider({ children }: { children: ReactNode }) {
  const isDark = useSyncExternalStore(subscribe, readIsDark, () => false);

  // useMemo: o objeto só muda quando o tema muda (evita re-renderizar quem usa o tema à toa)
  const value = useMemo(() => ({ isDark, toggleTheme }), [isDark]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
