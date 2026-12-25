/*
 * O PERFIL DO GUIA em qualquer tela.
 * Mouse em cima, ou o Tab: aparece o cartão rápido. Clique, toque ou Enter: abre o perfil completo.
 *
 * Uso: const profile = useGuideProfile(guide);
 *   {...profile.hover} no que abre o cartão, onClick={profile.open} no botão, e {profile.element}
 *   em qualquer lugar da mesma tela, fora de links e parágrafos.
 */
import { useEffect, useRef, useState } from "react";
import type { FocusEvent, PointerEvent } from "react";
import GuideCard from "../components/agency/GuideCard";
import GuideDialog from "../components/agency/GuideDialog";
import type { Guide } from "../content/guides";

export function useGuideProfile(guide: Guide | undefined) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const timer = useRef(0);
  const opener = useRef<Element | null>(null);
  const returning = useRef(false); // o foco que volta não mostra o cartão de novo

  useEffect(() => () => clearTimeout(timer.current), []);

  function later(element: HTMLElement | null, delay: number) {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setAnchor(element), delay);
  }
  const hide = () => {
    clearTimeout(timer.current);
    setAnchor(null);
  };

  function open() {
    // Pelo botão do cartão, que some em seguida, o foco volta para o que mostrou o cartão
    opener.current = anchor ?? document.activeElement;
    hide();
    setIsOpen(true);
  }
  // O foco volta só depois que a janela fechou: com ela aberta, o navegador trava o resto da página
  useEffect(() => {
    if (!isOpen) return;
    return () => {
      returning.current = true;
      if (opener.current instanceof HTMLElement) opener.current.focus({ preventScroll: true });
      returning.current = false;
    };
  }, [isOpen]);

  const leave = () => later(null, 220); // dá tempo de o mouse chegar ao cartão
  const hover = {
    onPointerEnter: (event: PointerEvent<HTMLElement>) =>
      event.pointerType === "mouse" && later(event.currentTarget, 160),
    onPointerLeave: leave,
    onFocus: (event: FocusEvent<HTMLElement>) =>
      event.currentTarget.matches(":focus-visible") &&
      !returning.current &&
      setAnchor(event.currentTarget),
    onBlur: hide,
  };

  const element = guide && (
    <>
      {anchor && (
        <GuideCard
          guide={guide}
          anchor={anchor}
          onOpen={open}
          onHide={hide}
          onPointerEnter={() => clearTimeout(timer.current)}
          onPointerLeave={leave}
        />
      )}
      {isOpen && <GuideDialog guide={guide} onClose={() => setIsOpen(false)} />}
    </>
  );
  return { hover, open, element };
}
