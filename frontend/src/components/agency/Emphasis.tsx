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
  const parts = text.split("*");
  return parts.map((part, i) => {
    const words = parts.slice(0, i).join("").trim().split(" ").filter(Boolean).length;
    const rising = <RisingWords text={part.trim()} from={words} />;
    return (
      <Fragment key={i}>
        {part.startsWith(" ") && " "}
        {part && (i % 2 ? <em>{rising}</em> : rising)}
        {part.length > 1 && part.endsWith(" ") && " "}
      </Fragment>
    );
  });
}
