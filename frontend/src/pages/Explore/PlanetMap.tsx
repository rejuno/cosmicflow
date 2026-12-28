// O MAPA DOS PLANETAS em volta do Sol, com as posições de verdade. O tempo pode andar até 2 anos
import { useEffect, useState } from "react";
import Emphasis from "../../components/agency/Emphasis";
import { EXPLORE } from "../../content/texts/explore";
import { useFormat, useTexts } from "../../hooks/useSite";
import { addDays } from "../../lib/format";
import {
  distanceFromEarth,
  planetsOn,
  type PlanetKey,
  type PlanetNow,
  type SkyPlanet,
  type VisiblePlanet,
} from "../../lib/planets";
import { everyFrame } from "../../scenes/motion";

const [CENTER_X, CENTER_Y, FLATTEN] = [372, 208, 0.5];
const ORBITS: Record<PlanetKey, number> = {
  mercury: 48,
  venus: 80,
  earth: 116,
  mars: 156,
  jupiter: 228,
  saturn: 318,
};
const LAST_DAY = 730;
const DAYS_PER_SECOND = 45;
const [MILLION_KM, LIGHT_MINUTES] = [149.6, 8.317]; // em uma UA

function pointOf({ key, longitude }: PlanetNow) {
  const orbit = ORBITS[key];
  return {
    x: CENTER_X + orbit * Math.cos(longitude),
    y: CENTER_Y - FLATTEN * orbit * Math.sin(longitude),
  };
}

// A linha pontilhada, em arco, da Terra até o planeta
function pathTo(from: { x: number; y: number }, to: { x: number; y: number }): string {
  const lift = Math.hypot(to.x - from.x, to.y - from.y) * 0.28;
  const middle = [(from.x + to.x) / 2, Math.max(14, (from.y + to.y) / 2 - lift)];
  const [a, b, c] = [[from.x, from.y], middle, [to.x, to.y]].map((point) =>
    point.map((n) => n.toFixed(1)).join(" "),
  );
  return `M${a} Q${b} ${c}`;
}

type Props = {
  today: string;
  planet: VisiblePlanet;
  onChoose: (planet: VisiblePlanet) => void;
};

function Drawing({ planets, planet, onChoose }: Omit<Props, "today"> & { planets: PlanetNow[] }) {
  const t = useTexts(EXPLORE);
  const earth = pointOf(planets.find(({ key }) => key === "earth")!);
  return (
    <svg viewBox="0 0 744 400" role="img" aria-label={t.map.label}>
      <defs>
        <radialGradient id="explore-sun">
          <stop offset="0" stopColor="#ffe7c2" />
          <stop offset=".4" stopColor="#f4a6a0" stopOpacity=".5" />
          <stop offset="1" stopColor="#f4a6a0" stopOpacity="0" />
        </radialGradient>
      </defs>
      {planets.map(({ key }) => (
        <ellipse
          key={key}
          className="explore-orbit"
          cx={CENTER_X}
          cy={CENTER_Y}
          rx={ORBITS[key]}
          ry={ORBITS[key] * FLATTEN}
        />
      ))}
      {planets.map((item) => {
        const chosen = item.key === planet;
        if (item.key === "earth" || (!item.visible && !chosen)) return null;
        const look = `${chosen ? "active" : ""} ${item.visible ? "" : "faint"}`;
        return (
          <path
            key={item.key}
            className={`explore-path ${look}`}
            d={pathTo(earth, pointOf(item))}
          />
        );
      })}
      <circle cx={CENTER_X} cy={CENTER_Y} r="26" fill="url(#explore-sun)" />
      <circle cx={CENTER_X} cy={CENTER_Y} r="7" fill="#fff3dc" />
      {/* O clique no desenho é um atalho: com o teclado, a escolha é pela lista ao lado */}
      {planets.map((item) => {
        const { key, color, size } = item;
        const { x, y } = pointOf(item);
        const radius = size * 0.7;
        return (
          <g
            key={key}
            className={`explore-dot ${key === planet ? "active" : ""} ${key === "earth" ? "earth" : ""}`}
            transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}
            onClick={key === "earth" ? undefined : () => onChoose(key)}
          >
            <circle r="22" fill="transparent" />
            <circle className="explore-ring" r={radius + 5} />
            {key === "saturn" && (
              <ellipse
                rx={size * 1.5}
                ry={size * 0.45}
                fill="none"
                stroke={color}
                strokeWidth="1.5"
              />
            )}
            <circle r={radius} fill={color} />
            <text y={key === "mercury" ? radius + 21 : -radius - 11}>{t.planetNames[key]}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function PlanetMap({ today, planet, onChoose }: Props) {
  const t = useTexts(EXPLORE);
  const format = useFormat();
  const [days, setDays] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    let before = performance.now();
    let waiting = 0;
    return everyFrame((now) => {
      waiting += (Math.min(100, now - before) / 1000) * DAYS_PER_SECOND;
      before = now;
      const whole = Math.floor(waiting);
      waiting -= whole;
      if (whole) setDays((current) => (current + whole) % LAST_DAY);
    });
  }, [playing]);

  const date = addDays(today, days);
  const planets = planetsOn(date);
  const inSky = planets.filter((item): item is SkyPlanet => item.key !== "earth");
  const chosen = inSky.find(({ key }) => key === planet)!;
  const distance = distanceFromEarth(planet, date);

  return (
    <>
      <div className="explore-head">
        <h2 className="section-title">
          <Emphasis text={t.map.title} />
        </h2>
      </div>
      <div className="explore-panel">
        <div className="explore-map">
          <div className="explore-map__list" role="group" aria-label={t.map.list}>
            {inSky.map(({ key, visible }) => (
              <button
                key={key}
                type="button"
                aria-pressed={key === planet}
                onClick={() => onChoose(key)}
              >
                <span>{t.planetNames[key]}</span>
                <small className={visible ? "visible" : undefined}>
                  {visible ? t.map.visible : t.map.hidden}
                </small>
              </button>
            ))}
          </div>
          <div className="explore-map__stage">
            <Drawing planets={planets} planet={planet} onChoose={onChoose} />
          </div>
        </div>
        <div className="explore-map__foot">
          <div className="explore-map__facts">
            <b>{t.planetNames[planet]}</b>
            <span>{t.sighting(chosen.sighting)}.</span>
            <span>
              {t.map.distance(
                format.number(Math.round(distance * MILLION_KM)),
                Math.round(distance * LIGHT_MINUTES),
              )}
            </span>
          </div>
          <div className="explore-time">
            <button type="button" className="btn btn--primary" onClick={() => setPlaying(!playing)}>
              {playing ? t.map.pause : t.map.play}
            </button>
            <div>
              <label htmlFor="explore-days">
                {days === 0
                  ? t.map.today
                  : format.datePart(date, { day: "numeric", month: "short", year: "numeric" })}
              </label>
              <input
                id="explore-days"
                type="range"
                min="0"
                max={LAST_DAY}
                value={days}
                onChange={(event) => {
                  setPlaying(false);
                  setDays(Number(event.target.value));
                }}
              />
            </div>
            <button
              type="button"
              className="explore-link"
              disabled={days === 0}
              onClick={() => {
                setPlaying(false);
                setDays(0);
              }}
            >
              {t.map.back}
            </button>
          </div>
        </div>
      </div>
      <p className="explore-note explore-map__note">{t.map.note}</p>
    </>
  );
}
