import { useState } from "react";
import type { Language } from "../services/types";

const SUPPORTED_LANGUAGES: Language[] = ["pt", "en", "es", "ja"];

// Idioma do navegador ("pt-BR" → "pt"); se não for suportado, inglês
export function detectLanguage(): Language {
  const browserLang = navigator.language.split("-")[0] as Language;
  return SUPPORTED_LANGUAGES.includes(browserLang) ? browserLang : "en";
}

// Hook: o idioma de quem está usando o site (detectado uma vez, quando o componente monta)
export function useLanguage(): Language {
  const [language] = useState(detectLanguage);
  return language;
}
