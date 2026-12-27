// UMA BUSCA que espera a pessoa parar de digitar antes de perguntar ao servidor
import { useEffect, useRef, useState } from "react";
import Field from "../../components/agency/Field";

const WAIT_MS = 400;

type Props = { name: string; label: string; value: string; onSearch: (text: string) => void };

export default function SearchField({ name, label, value, onSearch }: Props) {
  const [text, setText] = useState(value);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Voltar no navegador muda a busca do endereço, e o campo acompanha
  const [last, setLast] = useState(value);
  if (value !== last) {
    setLast(value);
    if (value !== text.trim()) setText(value);
  }

  return (
    <Field
      label={label}
      name={name}
      type="search"
      autoComplete="off"
      placeholder="Nome, e-mail ou telefone"
      maxLength={80}
      value={text}
      onChange={(event) => {
        const next = event.target.value;
        setText(next);
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => onSearch(next.trim()), WAIT_MS);
      }}
    />
  );
}
