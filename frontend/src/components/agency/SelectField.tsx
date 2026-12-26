// UM CAMPO DE ESCOLHA, com rótulo e erro ligados a ele, como em Field
import type { ReactNode } from "react";

type Props = {
  name: string;
  label: string;
  value: string;
  onSelect: (value: string) => void;
  error?: string;
  wide?: boolean;
  children: ReactNode; // as opções
};

export default function SelectField(props: Props) {
  const { name, label, value, onSelect, error, wide, children } = props;
  const id = `field-${name}`;
  return (
    <div className={`field${wide ? " field--wide" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        name={name}
        value={value}
        onChange={(event) => onSelect(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
      >
        {children}
      </select>
      {error && (
        <p className="field__error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}
