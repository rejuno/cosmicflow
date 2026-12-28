import type { SkyLevel } from "../services/types";
import { inTwoLanguages } from "./language";

// A cor de cada nível nunca vai sozinha: sempre tem o nome ou a nota ao lado
export const LEVEL_DOTS: Record<SkyLevel, string> = {
  good: "dot-good",
  fair: "dot-fair",
  poor: "dot-poor",
};
export const LEVEL_NAMES = inTwoLanguages<Record<SkyLevel, string>>({
  pt: { good: "Céu bom", fair: "Céu médio", poor: "Céu fechado" },
  en: { good: "Good sky", fair: "Fair sky", poor: "Cloudy sky" },
});
// O que dá para esperar da noite
export const LEVEL_PHRASES = inTwoLanguages<Record<SkyLevel, string>>({
  pt: {
    good: "Noite linda para ver estrelas",
    fair: "Dá para ver as estrelas mais fortes",
    poor: "Céu fechado. Melhor outra noite",
  },
  en: {
    good: "A beautiful night for stargazing",
    fair: "You can see the brightest stars",
    poor: "Cloudy sky. Better pick another night",
  },
});
