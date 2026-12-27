// O que as telas escrevem sobre uma noite cancelada
import type { NightCancelReason, NightTarget } from "../services/types";
import { formatHour, formatScore, formatShortDate, plural } from "./format";

export const REASONS: Record<NightCancelReason, string> = {
  sky: "Previsão de céu fechado",
  rain: "Previsão de chuva forte",
  guide: "Imprevisto com quem ia guiar",
  road: "Problema na estrada",
};

type Night = Pick<NightTarget, "date" | "startsAt" | "sky">;

// "Sáb., 16 de jan., 20h, céu 8,2"
export function nightLabel({ date, startsAt, sky }: Night): string {
  const score = sky.status === "available" ? `, céu ${formatScore(sky.score)}` : "";
  return `${formatShortDate(date)}, ${formatHour(startsAt)}${score}`;
}

// Por que o grupo não pode ir. Vazio: pode
export function whyNot({ fits, repeated, freeSeats }: NightTarget): string {
  if (fits) return "";
  if (repeated > 0) return "um cliente já tem reserva";
  return freeSeats === 0 ? "lotada" : `só ${plural(freeSeats, "vaga", "vagas")}`;
}
