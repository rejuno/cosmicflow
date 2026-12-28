// O MÊS INTEIRO, com a Lua de cada noite. O dia escolhido aparece grande, ao lado
import { useState } from "react";
import Emphasis from "../../components/agency/Emphasis";
import Moon from "../../components/agency/Moon";
import { EXPLORE } from "../../content/texts/explore";
import { useFormat, useSiteLanguage } from "../../hooks/useSite";
import { capitalize } from "../../lib/format";
import { addMonths, monthDays, monthOf } from "../../lib/month";
import { DARK_MOON, FIRST_PHOTO, moonHint, moonLight, moonName, moonPhase } from "../../lib/moon";
import type { SkyScore } from "../../services/types";
import MoonPhoto from "./MoonPhoto";
import { Arrows } from "./Panel";
import PhotoDialog from "./PhotoDialog";

// Uma semana qualquer que começa no domingo, para os nomes dos dias
const WEEK = Array.from({ length: 7 }, (_, i) => `2026-11-0${i + 1}`);

type Props = {
  today: string;
  day: string;
  place: string;
  nights: (SkyScore | undefined)[];
  onDay: (day: string) => void;
};

export default function LunarCalendar({ today, day, place, nights, onDay }: Props) {
  const language = useSiteLanguage();
  const t = EXPLORE[language];
  const format = useFormat();
  // O mês acompanha o dia escolhido, até a pessoa usar as setas
  const [browsed, setBrowsed] = useState<{ day: string; month: string }>();
  const month = browsed?.day === day ? browsed.month : monthOf(day);
  const [open, setOpen] = useState(false);

  const { blanks, days } = monthDays(month);
  const phase = moonPhase(day);
  const score = nights.find((night) => night?.date === day)?.score ?? null;

  return (
    <>
      <div className="explore-head">
        <h2 className="section-title">
          <Emphasis text={t.calendar.title} />
        </h2>
        <p className="explore-month" aria-live="polite">
          {capitalize(format.datePart(`${month}-01`, { month: "long", year: "numeric" }))}
        </p>
        <Arrows
          labels={[t.calendar.previous, t.calendar.next]}
          onMove={(step) => setBrowsed({ day, month: addMonths(month, step) })}
        />
      </div>
      <div className="explore-panel explore-calendar">
        <div className="explore-calendar__days">
          {WEEK.map((date) => (
            <span key={date} className="explore-calendar__head" aria-hidden="true">
              {format.weekday(date)}
            </span>
          ))}
          {Array.from({ length: blanks }, (_, i) => (
            <span key={i} />
          ))}
          {days.map((date) => {
            const phaseOfDay = moonPhase(date);
            const dark = moonLight(phaseOfDay) < DARK_MOON;
            return (
              <button
                key={date}
                type="button"
                className={`explore-day ${date === today ? "today" : ""} ${dark ? "dark" : ""}`}
                aria-pressed={date === day}
                aria-label={`${format.datePart(date, { day: "numeric", month: "long" })}, ${moonName(phaseOfDay, language)}`}
                onClick={() => onDay(date)}
              >
                <b>{Number(date.slice(8))}</b>
                <Moon phase={phaseOfDay} size={24} />
              </button>
            );
          })}
        </div>
        <div className="explore-calendar__side" aria-live="polite">
          <MoonPhoto phase={phase} />
          <div>
            <h3>{capitalize(format.longDate(day))}</h3>
            <p>
              {moonName(phase, language)}, {t.moon.lit(Math.round(moonLight(phase) * 100))}.{" "}
              {moonHint(phase, language)}.
            </p>
            {score !== null && (
              <p>
                {t.calendar.score(place)} <b>{format.score(score)}</b>
              </p>
            )}
            {day >= FIRST_PHOTO && day < today && (
              <button type="button" className="explore-link" onClick={() => setOpen(true)}>
                {t.photo.ofDay} <span aria-hidden="true">→</span>
              </button>
            )}
            <p className="explore-note">
              <i className="explore-calendar__sample" aria-hidden="true" />
              {t.calendar.good}
            </p>
          </div>
        </div>
      </div>
      {open && <PhotoDialog date={day} onClose={() => setOpen(false)} />}
    </>
  );
}
