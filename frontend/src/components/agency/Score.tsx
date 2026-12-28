import { COMMON } from "../../content/texts/common";
import { useFormat, useSiteLanguage } from "../../hooks/useSite";
import { LEVEL_DOTS, LEVEL_NAMES } from "../../lib/sky";
import type { NightSky } from "../../services/types";

// A nota de uma noite, ou por que ela ainda não existe
export default function Score({ sky }: { sky: NightSky }) {
  const language = useSiteLanguage();
  const format = useFormat();
  const t = COMMON[language];
  if (sky.status !== "available") {
    return (
      <span className="score__none">{sky.status === "too_early" ? t.tooEarly : t.noForecast}</span>
    );
  }
  return (
    <span className={`score score--${sky.level}`}>
      <i className={LEVEL_DOTS[sky.level]} aria-hidden="true" />
      <b>{format.score(sky.score)}</b> <span>{LEVEL_NAMES[language][sky.level]}</span>
    </span>
  );
}
