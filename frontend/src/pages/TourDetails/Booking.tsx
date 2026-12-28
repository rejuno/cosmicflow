/*
 * A CAIXA DE RESERVA: quantas pessoas, qual noite e quanto dá.
 * Aqui a pessoa só escolhe. A confirmação é na página Reservar, e quem confere a vaga é o servidor.
 */
import LoadError from "../../components/agency/LoadError";
import { useState } from "react";
import type { ReactNode, Ref } from "react";
import Moon from "../../components/agency/Moon";
import WatchSky from "../../components/agency/WatchSky";
import SiteLink from "../../components/agency/SiteLink";
import { COMMON } from "../../content/texts/common";
import { TOUR_PAGE } from "../../content/texts/tour";
import { useFormat, useLinks, useSiteLanguage, useTexts } from "../../hooks/useSite";
import { withChoice } from "../../lib/bookingChoice";
import { bestNight } from "../../lib/departures";
import { moonHint, moonName, moonPhase } from "../../lib/moon";
import { LEVEL_DOTS } from "../../lib/sky";
import type { Night } from "../../services/types";

const FIRST_NIGHTS = 9;

type Choice = { night?: string; people?: number };
type Props = {
  ref: Ref<HTMLElement>;
  slug: string;
  price: ReactNode;
  nights: Night[];
  selected?: Night;
  linked: string | null; // a data que veio no link
  people: number;
  maxPeople: number;
  status: "loading" | "error" | "ready";
  error: Error | null;
  onRetry: () => void;
  onChoose: (choice: Choice) => void;
};

function NightOption({
  night,
  people,
  best,
  checked,
  onChange,
}: {
  night: Night;
  people: number;
  best: boolean;
  checked: boolean;
  onChange: () => void;
}) {
  const t = useTexts(TOUR_PAGE).booking;
  const format = useFormat();
  const { date, freeSeats, sky } = night;
  const fits = freeSeats >= people;
  const score = sky.status === "available" ? format.score(sky.score) : null;
  const detail = !fits
    ? freeSeats === 0
      ? t.full
      : t.only(freeSeats)
    : (score ?? (sky.status === "too_early" ? t.noScore : t.noForecast));

  return (
    <label className="night-option">
      <input
        type="radio"
        name="night"
        checked={checked}
        disabled={!fits}
        onChange={onChange}
        aria-label={`${format.longDate(date)}, ${fits && score ? t.score(score) : detail}`}
      />
      <span>{format.datePart(date, { weekday: "short" })}</span>
      <b>{format.dayMonth(date)}</b>
      <small>
        {fits && sky.status === "available" && (
          <i className={LEVEL_DOTS[sky.level]} aria-hidden="true" />
        )}
        {detail}
        {best && t.best}
      </small>
    </label>
  );
}

function Summary({ night, people, slug }: { night: Night; people: number; slug: string }) {
  const language = useSiteLanguage();
  const t = TOUR_PAGE[language].booking;
  const common = COMMON[language];
  const links = useLinks();
  const format = useFormat();
  const { date, startsAt, freeSeats, sky, tour } = night;
  const phase = moonPhase(date);
  return (
    <>
      <div className="booking__choice" role="status">
        <Moon phase={phase} size={34} />
        <p>
          <b>
            {format.longDate(date)}, {format.hour(startsAt)}
          </b>
          {moonName(phase, language)}. {moonHint(phase, language)}.{" "}
          {freeSeats === 1 ? common.lastSeat : common.seats(freeSeats)}.
          {sky.status === "too_early" && t.scoreLater}
        </p>
      </div>
      <WatchSky
        key={night.id}
        night={night}
        sky={sky}
        signIn={withChoice(links.signIn, { tour: slug, date, people })}
      />
      <p className="booking__total">
        <span>{t.total}</span>
        <b>{format.price(tour.priceCents * people)}</b>
      </p>
      <SiteLink
        to={withChoice(links.book, { tour: slug, date, people })}
        className="btn btn--primary"
      >
        {t.submit}
      </SiteLink>
      <p className="booking__note">{t.note}</p>
    </>
  );
}

function Ready({ slug, nights, selected, linked, people, maxPeople, onChoose }: Props) {
  const language = useSiteLanguage();
  const t = TOUR_PAGE[language].booking;
  const common = COMMON[language];
  const links = useLinks();
  const [showAll, setShowAll] = useState(false);

  if (nights.length === 0) {
    return (
      <>
        <p className="booking__empty">{t.noDates}</p>
        <SiteLink to={links.contact} className="btn">
          {common.talk}
        </SiteLink>
      </>
    );
  }

  // A noite do link pode estar além das primeiras: nesse caso, a lista já começa completa
  const farLink = nights.findIndex(({ date }) => date === linked) >= FIRST_NIGHTS;
  const visible = showAll || farLink ? nights : nights.slice(0, FIRST_NIGHTS);
  const best = bestNight(nights.filter(({ freeSeats }) => freeSeats >= people));

  if (!selected) {
    return (
      <>
        <p className="booking__empty">{t.allFull}</p>
        <SiteLink to={links.contact} className="btn">
          {common.talk}
        </SiteLink>
      </>
    );
  }

  return (
    <>
      <div className="booking__people">
        <span id="people-label">{t.people}</span>
        <div role="group" aria-labelledby="people-label">
          <button
            type="button"
            aria-label={t.fewer}
            disabled={people <= 1}
            onClick={() => onChoose({ people: people - 1 })}
          >
            −
          </button>
          <output aria-live="polite">{people}</output>
          <button
            type="button"
            aria-label={t.more}
            disabled={people >= maxPeople}
            onClick={() => onChoose({ people: people + 1 })}
          >
            +
          </button>
        </div>
      </div>
      <fieldset className="booking__nights">
        <legend>{t.choose}</legend>
        <div>
          {visible.map((night) => (
            <NightOption
              key={night.id}
              night={night}
              people={people}
              best={night === best}
              checked={night === selected}
              onChange={() => onChoose({ night: night.id })}
            />
          ))}
        </div>
        {visible.length < nights.length && (
          <button type="button" className="booking__more" onClick={() => setShowAll(true)}>
            {t.seeMore(nights.length - visible.length)}
          </button>
        )}
      </fieldset>
      <Summary night={selected} people={people} slug={slug} />
    </>
  );
}

export default function Booking(props: Props) {
  const t = useTexts(TOUR_PAGE).booking;
  const { ref, price, status, error, onRetry } = props;
  return (
    <aside ref={ref} id="reservar" className="booking" aria-label={t.label}>
      <p>{price}</p>
      {status === "ready" && <Ready {...props} />}
      {status === "loading" && (
        <div className="booking__waiting" role="status">
          <p>{t.waiting}</p>
          <div aria-hidden="true">
            {Array.from({ length: FIRST_NIGHTS }, (_, i) => (
              <i key={i} />
            ))}
          </div>
        </div>
      )}
      {status === "error" && (
        <div className="booking__empty" role="alert">
          <LoadError message={t.failed} error={error} onRetry={onRetry} />
        </div>
      )}
    </aside>
  );
}
