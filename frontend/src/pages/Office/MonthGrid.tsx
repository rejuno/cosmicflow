// O MÊS NO CALENDÁRIO: cada noite com horário, vagas e a cor da nota do céu
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { TOURS } from "../../content/tours";
import { DAYS_AHEAD } from "../../lib/agenda";
import {
  addDays,
  formatDatePart,
  formatHour,
  formatScore,
  formatShortDate,
} from "../../lib/format";
import { monthDays } from "../../lib/month";
import { LEVEL_DOTS, LEVEL_NAMES } from "../../lib/sky";
import type { AgendaNight } from "../../services/types";

const WEEK = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function Event({ night }: { night: AgendaNight }) {
  const { tour, guide, startsAt, sky, status, takenSeats, seats } = night;
  const cancelled = status === "cancelled";
  const level = sky?.status === "available" ? sky : null;
  const short = TOURS.find(({ slug }) => slug === tour.slug)?.shortName ?? tour.name;
  // A tela mostra o resumo; quem usa leitor de tela ouve tudo
  const full = [
    tour.name,
    `às ${formatHour(startsAt)}`,
    `com ${guide.name}`,
    cancelled ? "cancelada" : `${takenSeats} de ${seats} vagas`,
    level && `${LEVEL_NAMES.pt[level.level]}, nota ${formatScore(level.score)}`,
  ].filter(Boolean);

  return (
    <SiteLink to={LINKS.night(night.id)} className={`event${cancelled ? " event--cancelled" : ""}`}>
      <span className="sr-only">{full.join(", ")}</span>
      <i className={level ? LEVEL_DOTS[level.level] : "dot-unknown"} aria-hidden="true" />
      <b aria-hidden="true">{short}</b>
      <small aria-hidden="true">
        {cancelled ? "Cancelada" : `${formatHour(startsAt)}, ${takenSeats}/${seats}`}
      </small>
    </SiteLink>
  );
}

type Props = {
  month: string;
  today: string;
  nights: AgendaNight[];
  onOpen: (date: string) => void;
};

export default function MonthGrid({ month, today, nights, onOpen }: Props) {
  const last = addDays(today, DAYS_AHEAD);
  const { blanks, days } = monthDays(month);
  return (
    <section className="month" aria-label="Calendário do mês">
      <div className="month__week" aria-hidden="true">
        {WEEK.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <ol>
        {Array.from({ length: blanks }, (_, i) => (
          <li key={`blank-${i}`} className="month__blank" aria-hidden="true" />
        ))}
        {days.map((date) => (
          <li
            key={date}
            className={date < today ? "month__past" : undefined}
            aria-current={date === today ? "date" : undefined}
          >
            <time
              dateTime={date}
              aria-label={formatDatePart(date, { day: "numeric", month: "long" })}
            >
              {Number(date.slice(8))}
            </time>
            {nights
              .filter((night) => night.date === date)
              .map((night) => (
                <Event key={night.id} night={night} />
              ))}
            {date >= today && date <= last && (
              <button
                type="button"
                className="month__add"
                aria-label={`Abrir uma noite em ${formatShortDate(date)}`}
                onClick={() => onOpen(date)}
              >
                +
              </button>
            )}
          </li>
        ))}
      </ol>
      <p className="calendar__legend">
        {(["good", "fair", "poor"] as const).map((level) => (
          <span key={level}>
            <i className={LEVEL_DOTS[level]} />
            {LEVEL_NAMES.pt[level]}
          </span>
        ))}
        <span>
          <i className="dot-unknown" />
          Sem nota
        </span>
      </p>
    </section>
  );
}
