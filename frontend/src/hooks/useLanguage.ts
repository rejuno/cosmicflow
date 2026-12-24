import { useSyncExternalStore } from "react";
import type { Language } from "../services/types";

const SUPPORTED_LANGUAGES: Language[] = ["pt", "en", "es", "ja"];

// Idioma do navegador ("pt-BR" → "pt"); se não for suportado, inglês
export function detectLanguage(): Language {
  const browserLang = navigator.language.split("-")[0] as Language;
  return SUPPORTED_LANGUAGES.includes(browserLang) ? browserLang : "en";
}

// O idioma não muda com a página aberta: não há o que acompanhar
const subscribe = () => () => {};

// Hook: o idioma de quem está usando o site.
// Na página gerada na publicação ainda não há visitante, então vale o inglês do <html lang="en">
export function useLanguage(): Language {
  return useSyncExternalStore(subscribe, detectLanguage, () => "en");
}
