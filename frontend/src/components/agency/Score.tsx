import { formatScore } from "../../lib/format";
import { LEVEL_DOTS, LEVEL_NAMES } from "../../lib/sky";
import type { NightSky } from "../../services/types";

// A nota de uma noite, ou por que ela ainda não existe
export default function Score({ sky }: { sky: NightSky }) {
  if (sky.status !== "available") {
    return (
      <span className="score__none">
        {sky.status === "too_early" ? "Nota do céu 7 dias antes" : "Previsão fora do ar"}
      </span>
    );
  }
  return (
    <span className={`score score--${sky.level}`}>
      <i className={LEVEL_DOTS[sky.level]} aria-hidden="true" />
      <b>{formatScore(sky.score)}</b> <span>{LEVEL_NAMES[sky.level]}</span>
    </span>
  );
}
