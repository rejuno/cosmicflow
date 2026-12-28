// O TOPO, com o planeta em 3D que a pessoa escolhe. O 3D só é baixado depois que a página abre
import { useEffect, useRef } from "react";
import { RisingTitle } from "../../components/agency/Emphasis";
import { EXPLORE } from "../../content/texts/explore";
import { useTexts } from "../../hooks/useSite";
import { skyPlanetsOn, type VisiblePlanet } from "../../lib/planets";
import type { PlanetScene } from "../../scenes/planet";

type Props = {
  today: string | null;
  planet: VisiblePlanet | null;
  onChoose: (planet: VisiblePlanet) => void;
  onStart: () => void;
};

export default function Hero({ today, planet, onChoose, onStart }: Props) {
  const t = useTexts(EXPLORE);
  const box = useRef<HTMLElement>(null);
  const scene = useRef<PlanetScene>(null);
  const wanted = useRef(planet);
  const ready = planet !== null;

  useEffect(() => {
    wanted.current = planet;
    if (planet) scene.current?.show(planet);
  }, [planet]);

  // O planeta é um extra: sem placa de vídeo, a página segue com o céu ao fundo
  useEffect(() => {
    if (!ready) return;
    let active = true;
    const host = box.current!;
    import("../../scenes/planet")
      .then(({ startPlanet }) => {
        if (active) scene.current = startPlanet(host, wanted.current!);
      })
      .catch((error) => {
        host.dataset.noPlanet = "";
        console.warn("Planeta 3D desligado:", error);
      });
    return () => {
      active = false;
      delete host.dataset.noPlanet;
      scene.current?.stop();
      scene.current = null;
    };
  }, [ready]);

  const planets = today ? skyPlanetsOn(today) : [];
  const chosen = planets.find(({ key }) => key === planet);

  return (
    <section ref={box} className="explore-hero">
      <div className="wrap">
        <div className="explore-hero__text">
          <h1 className="giant-title">
            <RisingTitle text={t.hero.title} />
          </h1>
          <p>{t.hero.text}</p>
          <button type="button" className="btn btn--primary" onClick={onStart}>
            {t.hero.start} <span aria-hidden="true">→</span>
          </button>
          <div className="explore-choice">
            <div className="explore-tabs" role="group" aria-label={t.hero.choose}>
              {planets.map(({ key }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={key === planet}
                  onClick={() => onChoose(key)}
                >
                  {t.planetNames[key]}
                </button>
              ))}
            </div>
            <p aria-live="polite">
              {chosen && (
                <>
                  <i className={chosen.visible ? "dot-good" : "dot-poor"} aria-hidden="true" />
                  {chosen.visible && `${t.hero.visible} `}
                  {t.sighting(chosen.sighting)}.
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
