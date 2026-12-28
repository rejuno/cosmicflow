/*
 * O CARTÃO RÁPIDO DO GUIA. É um resumo para quem usa o mouse ou enxerga o foco do teclado:
 * o leitor de tela pula, porque o perfil completo tem tudo isso e mais.
 */
import { useEffect, useRef } from "react";
import { SKILLS_IN, type Guide } from "../../content/guides";
import { photoUrl } from "../../content/photos";
import { COMMON } from "../../content/texts/common";
import { useTexts } from "../../hooks/useSite";
import Photo from "./Photo";
import "./guide-profile.css";

const EDGE = 12;
const GAP = 10;

type Props = {
  guide: Guide;
  anchor: HTMLElement;
  onOpen: () => void;
  onHide: () => void;
  onPointerEnter: () => void;
  onPointerLeave: () => void;
};

export default function GuideCard({ guide, anchor, onOpen, onHide, ...pointer }: Props) {
  const card = useRef<HTMLDivElement>(null);
  const t = useTexts(COMMON).guide;
  const best = useTexts(SKILLS_IN)
    .map((name, i) => ({ name, value: guide.skills[i] }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 3);

  useEffect(() => {
    const element = card.current!;
    // popover: fica por cima de tudo, mesmo dentro de uma área que corta o que sobra
    element.showPopover?.();
    const target = anchor.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = element;
    const below = target.bottom + GAP;
    const fits = below + height <= innerHeight - EDGE;
    element.style.left = `${Math.max(EDGE, Math.min(innerWidth - width - EDGE, target.left))}px`;
    element.style.top = `${Math.max(EDGE, fits ? below : target.top - height - GAP)}px`;
  }, [anchor]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onHide();
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onHide, { passive: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onHide);
    };
  });

  return (
    <div
      ref={card}
      className="guide-card"
      popover="manual"
      aria-hidden="true"
      // Sem isso, o clique tira o foco do botão da página, e o cartão some antes de abrir o perfil
      onMouseDown={(event) => event.preventDefault()}
      {...pointer}
    >
      <div className="guide-card__top">
        <Photo src={photoUrl(guide.face, "mini")} alt="" width="76" height="76" />
        <div>
          <b>{guide.name}</b>
          <span>{guide.role}</span>
        </div>
      </div>
      <p>{guide.about}</p>
      <ul>
        {best.map(({ name, value }) => (
          <li key={name}>
            {name}
            <progress max={10} value={value} />
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn--primary" tabIndex={-1} onClick={onOpen}>
        {t.profile}
      </button>
    </div>
  );
}
