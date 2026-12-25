// O ROTEIRO DA NOITE. Com a hora de saída, mostra os horários; sem ela, quanto tempo depois
import type { TourContent } from "../../content/tours";
import { addMinutes, formatDuration, formatHour } from "../../lib/format";
import "./schedule.css";

type Props = { items: TourContent["schedule"]; startsAt?: string };

export default function Schedule({ items, startsAt }: Props) {
  return (
    <ol className="tour-schedule">
      {items.map(({ after, title, text }) => (
        <li key={title}>
          <span className="tour-schedule__time">
            {startsAt
              ? formatHour(addMinutes(startsAt, after))
              : after
                ? `+${formatDuration(after)}`
                : "Início"}
          </span>
          <h3>{title}</h3>
          <p>{text}</p>
        </li>
      ))}
    </ol>
  );
}
