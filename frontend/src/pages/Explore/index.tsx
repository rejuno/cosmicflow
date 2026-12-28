/*
 * EXPLORAR O CÉU: as ferramentas do CosmicDay no visual da Trilha Celeste.
 * O título vai pronto no HTML. O que depende do dia de hoje só entra no navegador.
 */
import { useEffect, useState } from "react";
import Footer from "../../components/agency/Footer";
import { coordinatesOf, placesIn } from "../../content/places";
import { EXPLORE } from "../../content/texts/explore";
import { useSkyWeek } from "../../hooks/queries";
import { useSiteLanguage } from "../../hooks/useSite";
import { useToday } from "../../hooks/useToday";
import { languageOf } from "../../lib/language";
import { agencyMeta } from "../../lib/meta";
import { favoritePlanet, type VisiblePlanet } from "../../lib/planets";
import { prefersReducedMotion } from "../../scenes/motion";
import AstronautPanel from "./AstronautPanel";
import Hero from "./Hero";
import LocalSky from "./LocalSky";
import LunarCalendar from "./LunarCalendar";
import MoonToday from "./MoonToday";
import PhotoOfDay from "./PhotoOfDay";
import PlanetMap from "./PlanetMap";
import SpecialDate from "./SpecialDate";
import Today, { type Target } from "./Today";
import "./explore.css";

export const meta = ({ location: { pathname } }: { location: { pathname: string } }) =>
  agencyMeta({
    ...EXPLORE[languageOf(pathname)].meta,
    image: "via-lactea-parque",
    pathname,
  });

// Rola até o quadro e acende a borda dele por um instante
function goTo(id: string) {
  const section = document.getElementById(id);
  if (!section) return;
  const calm = prefersReducedMotion();
  section.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
  const panel = section.matches(".explore-panel")
    ? section
    : section.querySelector(".explore-panel");
  const lit = { borderColor: "#f4a6a0", boxShadow: "0 0 0 4px rgba(244, 166, 160, 0.18)" };
  if (!calm) panel?.animate?.([lit, { ...lit, offset: 0.45 }, {}], 1800);
}

export default function Explore() {
  const language = useSiteLanguage();
  const t = EXPLORE[language];
  const today = useToday();
  const [chosenPlanet, setPlanet] = useState<VisiblePlanet>();
  const [chosenDay, setDay] = useState<string>();
  const [placeIndex, setPlace] = useState(0);
  const place = placesIn(language)[placeIndex];
  const week = useSkyWeek(coordinatesOf(place));
  const planet = chosenPlanet ?? (today === null ? null : favoritePlanet(today));

  // Um link como /explorar#planetas: o quadro só existe agora, depois de o navegador já ter rolado
  const ready = today !== null;
  useEffect(() => {
    if (ready && location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, [ready]);

  function go(target: Target) {
    if (target.section === "planetas") setPlanet(target.planet);
    if (target.section === "calendario") setDay(target.day);
    goTo(target.section);
  }

  return (
    <>
      <div className="explore">
        <Hero
          today={today}
          planet={planet}
          onChoose={setPlanet}
          onStart={() => goTo("ferramentas")}
        />
        {today ? (
          <Today today={today} place={place.name} nights={week.nights} onGo={go} />
        ) : (
          <div className="explore-today" />
        )}
        <div id="ferramentas" className="wrap explore-grid" role="group" aria-label={t.tools}>
          <PhotoOfDay />
          {today ? (
            <MoonToday today={today} onMonth={() => goTo("calendario")} />
          ) : (
            <div className="explore-panel explore-wide" />
          )}
          <AstronautPanel />
          <LocalSky week={week} chosen={placeIndex} onChoose={setPlace} />
          {today ? <SpecialDate today={today} /> : <div className="explore-panel explore-wide" />}
        </div>
        <section id="calendario" className="explore-month-section">
          <div className="wrap">
            {today && (
              <LunarCalendar
                today={today}
                day={chosenDay ?? today}
                place={place.name}
                nights={week.nights}
                onDay={setDay}
              />
            )}
          </div>
        </section>
        <section id="planetas" className="explore-planets-section">
          <div className="wrap">
            {today && planet && <PlanetMap today={today} planet={planet} onChoose={setPlanet} />}
          </div>
        </section>
      </div>
      <Footer />
    </>
  );
}
