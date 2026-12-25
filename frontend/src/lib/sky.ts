import type { SkyLevel } from "../services/types";

// A cor de cada nível nunca vai sozinha: sempre tem o nome ou a nota ao lado
export const LEVEL_DOTS: Record<SkyLevel, string> = {
  good: "dot-good",
  fair: "dot-fair",
  poor: "dot-poor",
};
export const LEVEL_NAMES: Record<SkyLevel, string> = {
  good: "Céu bom",
  fair: "Céu médio",
  poor: "Céu fechado",
};
