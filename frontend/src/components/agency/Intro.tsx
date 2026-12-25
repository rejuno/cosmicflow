// A abertura da primeira visita. O movimento está em styles/agency.css, e quem a liga é public/theme.js
import { useEffect } from "react";
import { LogoMark } from "./Logo";

const DURATION = 2200;

export default function Intro() {
  // Terminou: sai da tela de vez, para não repetir quando a pessoa troca de página e volta
  useEffect(() => {
    const timer = setTimeout(
      () => document.documentElement.classList.remove("first-visit"),
      DURATION,
    );
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="intro" aria-hidden="true">
      <LogoMark className="intro__mark" />
      <div className="intro__name">
        {[..."Trilha Celeste"].map((letter, i) => (
          <span key={i}>{letter}</span>
        ))}
      </div>
    </div>
  );
}
