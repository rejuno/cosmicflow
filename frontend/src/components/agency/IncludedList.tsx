import { INCLUDED } from "../../content/included";

export default function IncludedList() {
  return (
    <>
      <ul className="included__items">
        {INCLUDED.map(({ label, icon }) => (
          <li key={label}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={icon} />
            </svg>
            {label}
          </li>
        ))}
      </ul>
      <p className="included__not">
        <b>Não inclui:</b> Transporte até o ponto de encontro, jantar e hospedagem.
      </p>
    </>
  );
}
