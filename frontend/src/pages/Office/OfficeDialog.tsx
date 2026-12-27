/*
 * A JANELA DAS TELAS DA AGÊNCIA: prende o foco, fecha com Esc e devolve o foco ao botão que abriu.
 * Clicar fora não fecha: aqui há formulários, e a pessoa perderia o que escreveu.
 */
import { useEffect, useId, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

type Props = { title: string; onClose: () => void; children: ReactNode };

export default function OfficeDialog({ title, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const titleId = useId();

  // useLayoutEffect: fecha antes de a janela sair da página. Depois, o navegador já não devolve o foco
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  // O título muda quando a janela mostra o resultado: quem usa leitor de tela precisa ouvir
  useEffect(() => heading.current?.focus(), [title]);

  return (
    <dialog
      ref={dialog}
      className="office-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <h2 id={titleId} ref={heading} tabIndex={-1}>
        {title}
      </h2>
      {children}
    </dialog>
  );
}
