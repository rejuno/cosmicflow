import { Fragment } from "react";

/*
 * Cada palavra dentro da sua "janela", de onde ela sobe. A ordem vem de uma classe (step-0, step-1...),
 * e não de style={{ }}, porque a CSP recusa estilo escrito no HTML pronto.
 */
export default function RisingWords({
  text,
  from = 0,
  className = "word",
}: {
  text: string;
  from?: number;
  className?: "word" | "rise";
}) {
  return text.split(" ").map((word, i) => (
    <Fragment key={i}>
      {i > 0 && " "}
      <span className={className}>
        <span className={`step-${from + i}`}>{word}</span>
      </span>
    </Fragment>
  ));
}
