import { Fragment } from "react";
import RisingWords from "./RisingWords";

// "Os passeios mais *procurados*": o trecho entre asteriscos sai em destaque
export default function Emphasis({ text }: { text: string }) {
  return text
    .split("*")
    .map((part, i) => (i % 2 ? <em key={i}>{part}</em> : <Fragment key={i}>{part}</Fragment>));
}

// O mesmo, com cada palavra subindo na sua vez
export function RisingTitle({ text }: { text: string }) {
  let emphasis = false;
  return text.split(" ").map((word, i) => {
    // "*estrelas*," vira "estrelas" em destaque e a vírgula ao lado, sempre na mesma linha
    const pieces = word.split("*");
    const drawn = pieces.map((piece, j) => {
      if (j) emphasis = !emphasis;
      if (!piece) return null;
      const rising = <RisingWords text={piece} from={i} />;
      return <Fragment key={j}>{emphasis ? <em>{rising}</em> : rising}</Fragment>;
    });
    return (
      <Fragment key={i}>
        {i > 0 && " "}
        <span className="whitespace-nowrap">{drawn}</span>
      </Fragment>
    );
  });
}
