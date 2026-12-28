// O ROTEIRO DA NOITE. Com a hora de saída, mostra os horários; sem ela, quanto tempo depois
import { COMMON } from "../../content/texts/common";
import type { TourContent } from "../../content/tours";
import { useFormat, useTexts } from "../../hooks/useSite";
import { addMinutes } from "../../lib/format";
import "./schedule.css";

type Props = { items: TourContent["schedule"]; startsAt?: string; now?: Date };

// Em que parte a noite está. Antes de começar e muito depois do fim, nenhuma
function currentStep(items: Props["items"], startsAt: string, now: Date): number {
  const minutes = (now.getTime() - Date.parse(startsAt)) / 60_000;
  const last = items.at(-1)?.after ?? 0;
  if (minutes < 0 || minutes > last + 60) return -1;
  return items.filter(({ after }) => after <= minutes).length - 1;
}

export default function Schedule({ items, startsAt, now }: Props) {
  const format = useFormat();
  const t = useTexts(COMMON).schedule;
  const current = startsAt && now ? currentStep(items, startsAt, now) : -1;
  return (
    <ol className="tour-schedule">
      {items.map(({ after, title, text }, i) => (
        <li key={title} aria-current={i === current ? "step" : undefined}>
          <span className="tour-schedule__time">
            {startsAt
              ? format.hour(addMinutes(startsAt, after))
              : after
                ? `+${format.duration(after)}`
                : t.start}
          </span>
          <h3>
            {title}
            {i === current && <b className="tour-schedule__now">{t.now}</b>}
          </h3>
          <p>{text}</p>
        </li>
      ))}
    </ol>
  );
}
