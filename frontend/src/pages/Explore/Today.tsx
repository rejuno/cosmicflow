// A FAIXA "HOJE NO CÉU": cada item leva ao quadro que fala dele
import { useEffect, useRef, useState } from "react";
import Emphasis from "../../components/agency/Emphasis";
import { EXPLORE } from "../../content/texts/explore";
import { useAstronautQuery } from "../../hooks/queries";
import { useFormat, useSiteLanguage } from "../../hooks/useSite";
import { useMinute } from "../../hooks/useToday";
import { moonHint, moonLight, moonName, moonPhase, nextMoon } from "../../lib/moon";
import { skyPlanetsOn, type VisiblePlanet } from "../../lib/planets";
import { prefersReducedMotion } from "../../scenes/motion";
import type { SkyScore } from "../../services/types";
import { Arrows } from "./Panel";

export type Target =
  | { section: "lua" | "ceu-local" | "astronauta" }
  | { section: "planetas"; planet: VisiblePlanet }
  | { section: "calendario"; day: string };

type Props = {
  today: string;
  place: string;
  nights: (SkyScore | undefined)[];
  onGo: (target: Target) => void;
};
type Item = {
  id: string;
  kind: "night" | "moon" | "planets" | "space";
  title: string;
  text: string;
  target: Target;
};

function useItems({ today, place, nights }: Omit<Props, "onGo">): Item[] {
  const language = useSiteLanguage();
  const t = EXPLORE[language];
  const format = useFormat();
  const minute = useMinute() ?? 0;
  const { data: astronaut } = useAstronautQuery();
  const items: Item[] = [];

  // O escuro de hoje, contado pelo horário que o servidor calculou
  const [tonight] = nights;
  if (tonight && tonight.score !== null) {
    const left = Math.round((Date.parse(tonight.darkStart) - minute) / 60_000);
    items.push({
      id: "dark",
      kind: "night",
      title: left > 0 ? t.today.darkIn(Math.floor(left / 60), left % 60) : t.today.dark,
      text: left > 0 ? t.today.darkAt(format.time(tonight.darkStart), place) : t.today.darkText,
      target: { section: "ceu-local" },
    });
  }

  const phase = moonPhase(today);
  items.push({
    id: "moon",
    kind: "moon",
    title: moonName(phase, language),
    text: `${t.moon.lit(Math.round(moonLight(phase) * 100))}. ${moonHint(phase, language)}.`,
    target: { section: "lua" },
  });

  for (const { key, visible, sighting } of skyPlanetsOn(today)) {
    if (!visible) continue;
    items.push({
      id: key,
      kind: "planets",
      title: t.today.planet(t.planetNames[key]),
      text: `${t.sighting(sighting)}.`,
      target: { section: "planetas", planet: key },
    });
  }

  const scored = nights.flatMap((night) => (night && night.score !== null ? [night] : []));
  const best = scored.reduce<(typeof scored)[number] | undefined>(
    (top, night) => (top && top.score >= night.score ? top : night),
    undefined,
  );
  if (best && best.level !== "poor") {
    const day = format.datePart(best.date, { weekday: "long" }).replace("-feira", "");
    items.push({
      id: "best",
      kind: "night",
      title: t.today.best(best.date === today ? t.today.tonight : day),
      text: t.today.bestText(format.score(best.score), place),
      target: { section: "ceu-local" },
    });
  }

  for (const which of ["new", "full"] as const) {
    const { date, days } = nextMoon(which, today);
    const day = format.datePart(date, { day: "numeric", month: "long" });
    const [title, text] =
      which === "new"
        ? [t.today.newMoon, t.today.newMoonText]
        : [t.today.fullMoon, t.today.fullMoonText];
    items.push({
      id: which,
      kind: "moon",
      title: title(t.today.inDays(days)),
      text: text(day),
      target: { section: "calendario", day: date },
    });
  }

  if (astronaut) {
    items.push({
      id: "astronaut",
      kind: "space",
      title: astronaut.name,
      text: `${t.astronaut.label}.`,
      target: { section: "astronauta" },
    });
  }
  return items;
}

export default function Today({ onGo, ...props }: Props) {
  const t = EXPLORE[useSiteLanguage()].today;
  const items = useItems(props);
  const [filter, setFilter] = useState("all");
  const [ends, setEnds] = useState<[boolean, boolean]>([true, false]);
  const track = useRef<HTMLDivElement>(null);
  const shown = items.filter(({ kind }) => filter === "all" || kind === filter);

  // Apaga a seta quando não há mais para onde ir
  function measure() {
    const { scrollLeft, clientWidth, scrollWidth } = track.current!;
    const now: [boolean, boolean] = [scrollLeft < 4, scrollLeft + clientWidth > scrollWidth - 4];
    setEnds((before) => (before[0] === now[0] && before[1] === now[1] ? before : now));
  }
  useEffect(() => {
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, [shown.length]);

  function move(step: -1 | 1) {
    const element = track.current!;
    const item = (element.firstElementChild as HTMLElement).offsetWidth;
    const count = Math.max(1, Math.floor(element.clientWidth / item));
    element.scrollBy({
      left: step * count * item,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }

  return (
    <section className="explore-today" aria-label={t.label}>
      <div className="wrap">
        <div className="explore-head">
          <h2 className="section-title">
            <Emphasis text={t.title} />
          </h2>
          <div className="explore-tabs" role="group" aria-label={t.filter}>
            {t.filters.map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={filter === value}
                onClick={() => {
                  setFilter(value);
                  track.current!.scrollLeft = 0;
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <Arrows labels={[t.previous, t.next]} disabled={ends} onMove={move} />
        </div>
        <div className="explore-panel">
          <div ref={track} className="explore-track" onScroll={measure}>
            {shown.map(({ id, title, text, target }) => (
              <button key={id} type="button" className="explore-item" onClick={() => onGo(target)}>
                <b>{title}</b>
                <span>{text}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
