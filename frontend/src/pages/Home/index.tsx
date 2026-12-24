/*
 * INÍCIO da Trilha Celeste.
 * O texto vai pronto no HTML. A nota do céu, os preços e as próximas noites são buscados no navegador.
 */
import { useEffect, useRef } from "react";
import { startClouds } from "../../scenes/clouds";
import { startPassages } from "../../scenes/passages";
import FinalCall from "./FinalCall";
import Gallery from "./Gallery";
import Guides from "./Guides";
import Showcase from "./Showcase";
import Stage from "./Stage";
import Testimonials from "./Testimonials";
import "./home.css";

const TITLE = "Trilha Celeste: passeios para ver estrelas na Chapada dos Veadeiros";
const DESCRIPTION =
  "Agência de astroturismo na Chapada dos Veadeiros. Escolha a noite com a melhor nota do céu.";

export const meta = () => [
  { title: TITLE },
  { name: "description", content: DESCRIPTION },
  { name: "theme-color", content: "#0e0b1f" },
  { property: "og:type", content: "website" },
  { property: "og:locale", content: "pt_BR" },
  { property: "og:title", content: TITLE },
  { property: "og:description", content: DESCRIPTION },
  { property: "og:image", content: "https://cosmicflow-eta.vercel.app/agency/img/via-lactea.webp" },
  // Enquanto o CosmicDay é a página inicial, esta não aparece no Google
  { name: "robots", content: "noindex" },
];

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
