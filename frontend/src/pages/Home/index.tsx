/*
 * INÍCIO da Trilha Celeste.
 * O texto vai pronto no HTML. A nota do céu, os preços e as próximas noites são buscados no navegador.
 */
import { useEffect, useRef } from "react";
import { HOME } from "../../content/texts/home";
import { languageOf } from "../../lib/language";
import { agencyMeta } from "../../lib/meta";
import { startClouds } from "../../scenes/clouds";
import { onFirstMove } from "../../scenes/motion";
import { startPassages } from "../../scenes/passages";
import FinalCall from "./FinalCall";
import Gallery from "./Gallery";
import Guides from "./Guides";
import Showcase from "./Showcase";
import Stage from "./Stage";
import Testimonials from "./Testimonials";
import "./home.css";

export const meta = ({ location: { pathname } }: { location: { pathname: string } }) =>
  agencyMeta({
    ...HOME[languageOf(pathname)].meta,
    image: "via-lactea",
    pathname,
  });

export default function Home() {
  const anchor = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = anchor.current?.closest<HTMLElement>(".trilha");
    if (!root) return;
    let active = true;
    const stops = [startClouds(root)];
    const wide = matchMedia("(min-width: 900px)");
    const cancel = onFirstMove(() => {
      stops.push(startPassages(root));
      // O telescópio traz uma biblioteca grande. O celular não tem espaço para ele, então nem a baixa
      if (!wide.matches) return;
      import("../../scenes/telescope")
        .then(({ startTelescope }) => {
          if (active) stops.push(startTelescope(root));
        })
        .catch((error) => {
          root.classList.add("no-telescope");
          console.warn("Telescópio 3D desligado:", error);
        });
    });
    return () => {
      active = false;
      cancel();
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
