/*
 * UM CAMPO DE FORMULÁRIO: rótulo, entrada e a mensagem de erro ligada a ela,
 * para o leitor de tela dizer o erro ao chegar no campo.
 */
import { useState } from "react";
import type { ComponentProps } from "react";
import { EyeIcon } from "./icons";

type Props = { label: string; error?: string; wide?: boolean; describedBy?: string } & Omit<
  ComponentProps<"input">,
  "id"
> & { name: string };

export default function Field({ label, error, wide, describedBy, type, ...input }: Props) {
  const [visible, setVisible] = useState(false);
  const id = `field-${input.name}`;
  const errorId = `${id}-error`;
  const field = (
    <input
      {...input}
      id={id}
      type={visible ? "text" : type}
      aria-invalid={error ? true : undefined}
      aria-describedby={[error && errorId, describedBy].filter(Boolean).join(" ") || undefined}
    />
  );

  return (
    <div className={`field${wide ? " field--wide" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {type === "password" ? (
        <span className="field__password">
          {field}
          <button
            type="button"
            aria-label={visible ? "Esconder senha" : "Mostrar senha"}
            aria-pressed={visible}
            onClick={() => setVisible(!visible)}
          >
            <EyeIcon />
          </button>
        </span>
      ) : (
        field
      )}
      {error && (
        <p className="field__error" id={errorId}>
          {error}
        </p>
      )}
    </div>
  );
}
