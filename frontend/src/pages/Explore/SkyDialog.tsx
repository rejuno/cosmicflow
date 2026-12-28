// A JANELA da página Explorar: prende o foco, fecha com Esc ou clicando fora, e devolve o foco
import { useLayoutEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { COMMON } from "../../content/texts/common";
import { useTexts } from "../../hooks/useSite";

type Props = { title: string; image?: ReactNode; onClose: () => void; children: ReactNode };

export default function SkyDialog({ title, image, onClose, children }: Props) {
  const t = useTexts(COMMON);
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const titleId = useId();

  // useLayoutEffect: fecha antes de a janela sair da página. Depois, o navegador já não devolve o foco
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    heading.current?.focus();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="sky-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      {image}
      <div className="sky-dialog__text">
        <h2 id={titleId} ref={heading} tabIndex={-1}>
          {title}
        </h2>
        {children}
        <button type="button" className="btn" onClick={onClose}>
          {t.close}
        </button>
      </div>
    </dialog>
  );
}
