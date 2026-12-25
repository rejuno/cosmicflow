// O desenho da constelação de cada guia
import type { Guide } from "../../content/guides";
import "./guide-art.css";

export default function Constellation({ lines }: { lines: Guide["constellation"] }) {
  // Uma estrela pode estar em duas linhas: desenha uma vez só
  const stars = new Map(lines.flatMap((line) => line.map((p, i) => [p.join(), { p, i }] as const)));
  return (
    <svg className="constellation" viewBox="0 0 100 100" aria-hidden="true">
      {lines.map((line, i) => (
        <polyline key={i} pathLength="1" points={line.map((p) => p.join(",")).join(" ")} />
      ))}
      {[...stars.values()].map(({ p: [x, y], i }) => (
        <g key={`${x},${y}`}>
          <circle className="constellation__halo" cx={x} cy={y} r={i % 3 ? 2.2 : 3.2} />
          <circle cx={x} cy={y} r={i % 3 ? 0.65 : 1} />
        </g>
      ))}
    </svg>
  );
}
