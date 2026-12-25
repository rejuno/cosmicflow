/*
 * PASSEIOS da Trilha Celeste: escolher o passeio e a noite.
 * Os textos vão prontos no HTML. Preços, saídas e notas do céu são buscados no navegador.
 */
import { useEffect, useRef, useState } from "react";
import Footer from "../../components/agency/Footer";
import TourCards from "../../components/agency/TourCards";
import { EVERYTHING, firstView } from "../../lib/departures";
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

export const meta = () =>
  agencyMeta({
    title: "Passeios para ver estrelas na Chapada dos Veadeiros · Trilha Celeste",
    description:
      "Observação guiada, astrofotografia e noite em família. Compare a nota do céu de cada data, reserve agora e pague só no dia.",
    image: "tripe-via-lactea",
  });

export default function Tours() {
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
      <TourCards
        title={
          <>
            Três jeitos de <em>ver o céu</em>
          </>
        }
      />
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
