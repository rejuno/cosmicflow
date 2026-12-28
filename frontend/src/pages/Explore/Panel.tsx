// O QUADRO de cada ferramenta: a barra com o nome e, quando há, as setas
import type { PointerEvent, ReactNode } from "react";

const ICONS = {
  photo: "M4 7h4l1.5-2h5L16 7h4v12H4zM12 9.600a3.4 3.4 0 1 1 0 6.8 3.4 3.4 0 0 1 0-6.800Z",
  moon: "M19 14.5A7.5 7.5 0 0 1 9.5 5 7.5 7.5 0 1 0 19 14.5Z",
  astronaut:
    "M12 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12ZM8.5 10a3.5 2.6 0 0 1 7 0 3.5 2.6 0 0 1-7 0ZM6 20c.6-2.6 2-4 3-4.600M18 20c-.6-2.6-2-4-3-4.6",
  cloud: "M7 18a4 4 0 0 1 .4-8 5.5 5.5 0 0 1 10.5 1.500A3.3 3.3 0 0 1 17.5 18Z",
  date: "M5 6h14v14H5zM5 10.500h14M9 3.5v4M15 3.5v4",
};

type ArrowsProps = {
  labels: [previous: string, next: string];
  onMove: (step: -1 | 1) => void;
  disabled?: [previous: boolean, next: boolean];
};

export function Arrows({ labels, onMove, disabled = [false, false] }: ArrowsProps) {
  return (
    <div className="explore-arrows">
      {([-1, 1] as const).map((step, i) => (
        <button
          key={step}
          type="button"
          aria-label={labels[i]}
          disabled={disabled[i]}
          onClick={() => onMove(step)}
        >
          {step < 0 ? "←" : "→"}
        </button>
      ))}
    </div>
  );
}

// A borda acende perto do mouse
function follow({ currentTarget, pointerType, clientX, clientY }: PointerEvent<HTMLElement>) {
  if (pointerType !== "mouse") return;
  const { left, top } = currentTarget.getBoundingClientRect();
  currentTarget.style.setProperty("--mx", `${Math.round(clientX - left)}px`);
  currentTarget.style.setProperty("--my", `${Math.round(clientY - top)}px`);
}

type PanelProps = {
  id: string;
  kind: string;
  icon: keyof typeof ICONS;
  label: string;
  arrows?: ReactNode;
  children: ReactNode;
};

export default function Panel({ id, kind, icon, label, arrows, children }: PanelProps) {
  return (
    <section id={id} className={`explore-panel ${kind}`} aria-label={label} onPointerMove={follow}>
      <div className="explore-bar">
        <span className="explore-label">
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d={ICONS[icon]} />
          </svg>
          {label}
        </span>
        {arrows}
      </div>
      {children}
    </section>
  );
}
