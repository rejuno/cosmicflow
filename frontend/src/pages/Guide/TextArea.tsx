// UM CAMPO DE TEXTO LONGO, com rótulo e erro ligados a ele, como em Field
import type { ComponentProps } from "react";

type Props = { label: string; name: string; error?: string } & Omit<
  ComponentProps<"textarea">,
  "id"
>;

export default function TextArea({ label, error, ...input }: Props) {
  const id = `field-${input.name}`;
  return (
    <div className="field field--wide">
      <label htmlFor={id}>{label}</label>
      <textarea
        rows={4}
        {...input}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <p className="field__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
