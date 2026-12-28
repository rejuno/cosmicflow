/*
 * PASSEIOS da Trilha Celeste: escolher o passeio e a noite.
 * Os textos vão prontos no HTML. Preços, saídas e notas do céu são buscados no navegador.
 */
import { useEffect, useRef, useState } from "react";
import Emphasis from "../../components/agency/Emphasis";
import Footer from "../../components/agency/Footer";
import TourCards from "../../components/agency/TourCards";
import { TOURS_PAGE } from "../../content/texts/tours";
import { useTexts } from "../../hooks/useSite";
import { EVERYTHING, firstView } from "../../lib/departures";
import { languageOf } from "../../lib/language";
import { agencyMeta } from "../../lib/meta";
import { prefersReducedMotion } from "../../scenes/motion";
import { startReveal } from "../../scenes/reveal";
import Departures from "./Departures";
import GroupCall from "./GroupCall";
import Hero from "./Hero";
import Included from "./Included";
import Places from "./Places";
import Steps from "./Steps";
import "./tours.css";

export const meta = ({ location: { pathname } }: { location: { pathname: string } }) =>
  agencyMeta({
    ...TOURS_PAGE[languageOf(pathname)].meta,
    image: "tripe-via-lactea",
    pathname,
  });

export default function Tours() {
  const t = useTexts(TOURS_PAGE);
  const page = useRef<HTMLDivElement>(null);
  const departures = useRef<HTMLElement>(null);
  const [view, setView] = useState(firstView(EVERYTHING));
  const [cleared, setCleared] = useState(0);

  useEffect(() => startReveal(page.current!), []);

  return (
    <div ref={page}>
      <Hero
        key={cleared} // "Limpar busca" devolve os campos ao começo
        onSearch={(search) => {
          setView((current) => ({ ...firstView(search), order: current.order }));
          departures.current?.scrollIntoView({
            behavior: prefersReducedMotion() ? "auto" : "smooth",
          });
        }}
      />
      <TourCards title={<Emphasis text={t.cards} />} />
      <Departures
        ref={departures}
        view={view}
        onChange={setView}
        onClear={() => {
          setView((current) => ({ ...firstView(EVERYTHING), order: current.order }));
          setCleared((count) => count + 1);
        }}
      />
      <Included />
      <Steps />
      <Places />
      <GroupCall />
      <Footer />
    </div>
  );
}
