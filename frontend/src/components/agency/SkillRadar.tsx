/* O gráfico de teia com as notas do guia. Ao abrir, cada ponta estica até a nota. */
import { useEffect, useRef } from "react";
import { SKILLS_IN } from "../../content/guides";
import { COMMON } from "../../content/texts/common";
import { useSiteLanguage } from "../../hooks/useSite";
import { clamp, everyFrame, prefersReducedMotion } from "../../scenes/motion";
import "./guide-art.css";

const AXES = SKILLS_IN.pt.length;
const [CENTER_X, CENTER_Y, RADIUS] = [150, 112, 78];

function pointAt(i: number, value: number): [number, number] {
  const angle = -Math.PI / 2 + (i * Math.PI * 2) / AXES;
  const distance = (RADIUS * value) / 10;
  return [CENTER_X + Math.cos(angle) * distance, CENTER_Y + Math.sin(angle) * distance];
}
const shapeOf = (values: number[]) =>
  values
    .map((value, i) =>
      pointAt(i, value)
        .map((n) => n.toFixed(1))
        .join(","),
    )
    .join(" ");

export default function SkillRadar({ skills, open }: { skills: number[]; open: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const language = useSiteLanguage();
  const names = SKILLS_IN[language];
  const best = Math.max(...skills);

  useEffect(() => {
    const shape = svg.current?.querySelector(".radar__shape");
    const dots = svg.current?.querySelectorAll(".radar__dot");
    if (!open || !shape || !dots || prefersReducedMotion()) return;
    const start = performance.now() + 220;
    function draw(values: number[]) {
      shape!.setAttribute("points", shapeOf(values));
      dots!.forEach((dot, i) => {
        const [x, y] = pointAt(i, values[i]);
        dot.setAttribute("cx", String(x));
        dot.setAttribute("cy", String(y));
      });
    }
    const stop = everyFrame((now) => {
      const steps = skills.map((_, i) => clamp((now - start - i * 90) / 850));
      // Passa um tiquinho da nota e volta
      draw(
        skills.map((skill, i) => {
          const v = steps[i] - 1;
          return Math.min(10.6, skill * (1 + 2.4 * v * v * v + 1.4 * v * v));
        }),
      );
      if (steps.every((step) => step === 1)) stop();
    });
    return () => {
      stop();
      draw(skills);
    };
  }, [open, skills]);

  return (
    <svg
      ref={svg}
      className="radar"
      viewBox="-22 0 344 224"
      role="img"
      aria-label={`${COMMON[language].guide.skills} ${names.map((name, i) => `${name} ${skills[i]}`).join(", ")}`}
    >
      {[10, 7.5, 5, 2.5].map((ring) => (
        <polygon key={ring} className="radar__ring" points={shapeOf(names.map(() => ring))} />
      ))}
      {names.map((name, i) => {
        const [x, y] = pointAt(i, 10);
        return (
          <line
            key={name}
            className="radar__axis"
            x1={CENTER_X}
            y1={CENTER_Y}
            x2={x.toFixed(1)}
            y2={y.toFixed(1)}
          />
        );
      })}
      <polygon className="radar__shape" points={shapeOf(skills)} />
      {skills.map((skill, i) => {
        const [x, y] = pointAt(i, skill);
        return (
          <circle key={i} className="radar__dot" cx={x.toFixed(1)} cy={y.toFixed(1)} r="3.4" />
        );
      })}
      {names.map((name, i) => {
        const [x, y] = pointAt(i, 11.5);
        const side = i % 3 === 0 ? "middle" : i < 3 ? "start" : "end";
        const drop = i === 0 ? -2 : i === 3 ? 10 : 4;
        return (
          <text
            key={name}
            className={`radar__name ${skills[i] === best ? "radar__name--best" : ""}`}
            x={x.toFixed(1)}
            y={(y + drop).toFixed(1)}
            textAnchor={side}
          >
            {name} <tspan>{skills[i]}</tspan>
          </text>
        );
      })}
    </svg>
  );
}
