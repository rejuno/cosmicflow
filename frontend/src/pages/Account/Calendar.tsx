// O CALENDÁRIO: as viagens da pessoa e os dias que ainda têm vaga, com a cor da nota do céu
import { useState } from "react";
import { sortBySky } from "../../lib/departures";
import { formatDatePart, plural } from "../../lib/format";
import { addMonths, monthDays, monthOf } from "../../lib/month";
import { LEVEL_DOTS } from "../../lib/sky";
import type { Booking, Night } from "../../services/types";

const WEEK = ["D", "S", "T", "Q", "Q", "S", "S"];

type Props = {
  today: string;
  bookings: Booking[];
  nights: Night[];
  day: string | null;
  onTrip: (id: string) => void;
  onDay: (date: string) => void;
};

export default function Calendar({ today, bookings, nights, day, onTrip, onDay }: Props) {
  const [shift, setShift] = useState(0);
  const month = addMonths(monthOf(today), shift);
  const { blanks, days } = monthDays(month);
  const active = bookings.filter(({ status }) => status !== "cancelled");

  return (
    <section className="card" aria-label="Calendário">
      <div className="card__head">
        <h2 aria-live="polite">
          {formatDatePart(days[0], { month: "long" })} <em>{month.slice(0, 4)}</em>
        </h2>
        <div className="arrows">
          <button
            type="button"
            aria-label="Mês anterior"
            disabled={shift <= -1}
            onClick={() => setShift(shift - 1)}
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Próximo mês"
            disabled={shift >= 1}
            onClick={() => setShift(shift + 1)}
          >
            →
          </button>
        </div>
      </div>
      <div className="calendar">
        {WEEK.map((letter, i) => (
          <span key={i} className="calendar__week" aria-hidden="true">
            {letter}
          </span>
        ))}
        {Array.from({ length: blanks }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {days.map((date) => {
          const trip = active.find(({ night }) => night.date === date);
          const open = sortBySky(nights.filter((night) => night.date === date));
          const sky = open[0]?.sky;
          const name = [
            formatDatePart(date, { day: "numeric", month: "long" }),
            trip && `sua viagem: ${trip.night.tour.name}`,
            open.length > 0 && plural(open.length, "saída com vaga", "saídas com vaga"),
          ].filter(Boolean);
          const state = trip
            ? date < today
              ? " calendar__day--past"
              : " calendar__day--trip"
            : "";
          return (
            <button
              key={date}
              type="button"
              className={`calendar__day${state}`}
              aria-current={date === today ? "date" : undefined}
              aria-pressed={!trip && open.length > 0 ? date === day : undefined}
              aria-label={name.join(", ")}
              disabled={!trip && open.length === 0}
              onClick={() => (trip ? onTrip(trip.id) : onDay(date))}
            >
              {Number(date.slice(8))}
              {open.length > 0 && (
                <i
                  className={sky?.status === "available" ? LEVEL_DOTS[sky.level] : "dot-unknown"}
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>
      <p className="calendar__legend">
        <span>
          <i className="calendar__mine" />
          Sua viagem
        </span>
        <span>
          <i className="dot-good" />
          <i className="dot-fair" />
          <i className="dot-poor" />
          Com vaga, pela nota do céu
        </span>
        <span>
          <i className="dot-unknown" />
          Com vaga, ainda sem nota
        </span>
      </p>
    </section>
  );
}
