import { createContext, useContext } from "react";

export type ThemeContextValue = {
  isDark: boolean;
  toggleTheme: () => void;
};

// O "canal" por onde o tema chega a qualquer componente, sem passar props
export const ThemeContext = createContext<ThemeContextValue | null>(null);

// Hook: lê o tema de qualquer lugar dentro do <ThemeProvider>
export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme precisa ser usado dentro de <ThemeProvider>");
  }
  return context;
}
