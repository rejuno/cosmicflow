/*
 * INÍCIO da Trilha Celeste.
 * O texto vai pronto no HTML. A nota do céu, os preços e as próximas noites são buscados no navegador.
 */
import { useEffect, useRef } from "react";
import { agencyMeta } from "../../lib/meta";
import { startClouds } from "../../scenes/clouds";
import { startPassages } from "../../scenes/passages";
import FinalCall from "./FinalCall";
import Gallery from "./Gallery";
import Guides from "./Guides";
import Showcase from "./Showcase";
import Stage from "./Stage";
import Testimonials from "./Testimonials";
import "./home.css";

export const meta = () =>
  agencyMeta({
    title: "Trilha Celeste: passeios para ver estrelas na Chapada dos Veadeiros",
    description:
      "Agência de astroturismo na Chapada dos Veadeiros. Escolha a noite com a melhor nota do céu.",
    image: "via-lactea",
  });

export default function Home() {
  const anchor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = anchor.current?.closest<HTMLElement>(".trilha");
    if (!root) return;
    let active = true;
    const stops = [startClouds(root), startPassages(root)];
    // O telescópio traz uma biblioteca grande: carrega depois, e sem ele a lista ocupa a página
    import("../../scenes/telescope")
      .then(({ startTelescope }) => {
        if (active) stops.push(startTelescope(root));
      })
      .catch((error) => {
        root.classList.add("no-telescope");
        console.warn("Telescópio 3D desligado:", error);
      });
    return () => {
      active = false;
      root.classList.remove("no-telescope");
      stops.forEach((stop) => stop());
    };
  }, []);

  return (
    <>
      <span ref={anchor} hidden />
      <Stage />
      <Showcase />
      <Guides />
      <Testimonials />
      <Gallery />
      <FinalCall />
    </>
  );
}
