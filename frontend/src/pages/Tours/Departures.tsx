/*
 * AS PRÓXIMAS SAÍDAS, com ordem e filtros.
 * O servidor grátis dorme e pode levar 1 minuto para acordar: enquanto isso, a lista guarda o lugar
 * das linhas e explica a espera.
 */
import Emphasis from "../../components/agency/Emphasis";
import LoadError from "../../components/agency/LoadError";
import { useRef } from "react";
import type { Dispatch, Ref, SetStateAction } from "react";
import Moon from "../../components/agency/Moon";
import Score from "../../components/agency/Score";
import SiteLink from "../../components/agency/SiteLink";
import { COMMON } from "../../content/texts/common";
import { TOURS_PAGE } from "../../content/texts/tours";
import { toursIn } from "../../content/tours";
import { useNextNightsQuery, useToursQuery } from "../../hooks/queries";
import { useFormat, useLinks, useSiteLanguage, useTexts } from "../../hooks/useSite";
import {
  BATCH,
  bestNight,
  EVERYTHING,
  findNights,
  sortBySky,
  type View,
} from "../../lib/departures";
import { todayInBrasilia } from "../../lib/format";
import { moonName, moonPhase } from "../../lib/moon";
import type { Night } from "../../services/types";

type DepartureProps = { night: Night; people: number; place?: string; best: boolean };

function Departure({ night, people, place, best }: DepartureProps) {
  const language = useSiteLanguage();
  const t = TOURS_PAGE[language].departures;
  const common = COMMON[language];
  const links = useLinks();
  const format = useFormat();
  const { date, startsAt, freeSeats, tour, sky } = night;
  const phase = moonPhase(date);

  return (
    <li className="departure">
      <p className="departure__day">
        <b>{Number(date.slice(8))}</b>
        <span>
          {format.datePart(date, { month: "short" })}
          <br />
          {format.datePart(date, { weekday: "short" })}
        </span>
      </p>
      <div className="departure__tour">
        <h3>
          <SiteLink to={links.tour(tour.slug)}>{tour.name}</SiteLink>
        </h3>
        <p>
          {format.hour(startsAt)}
          {place && `, ${place}`}
        </p>
      </div>
      <div className="departure__sky">
        <Score sky={sky} />
        <span className="departure__moon">
          <Moon phase={phase} size={16} />
          {moonName(phase, language)}
          {best && <b>{t.bestSky}</b>}
        </span>
      </div>
      <p className="departure__price">
        <b>{format.price(tour.priceCents * people)}</b>
        <span className={freeSeats <= 2 ? "departure__few" : undefined}>
          {freeSeats === 1 ? common.lastSeat : common.seats(freeSeats)}
        </span>
      </p>
      <SiteLink
        to={links.chooseNight(tour.slug, date, people)}
        className="btn btn--primary"
        aria-label={t.bookThis(tour.name, format.longDate(date))}
      >
        {t.book}
      </SiteLink>
    </li>
  );
}

function Waiting() {
  const t = useTexts(TOURS_PAGE).departures;
  return (
    <>
      <p className="departures__bar" role="status">
        {t.waiting}
      </p>
      <ul aria-hidden="true">
        {Array.from({ length: BATCH }, (_, i) => (
          <li key={i} className="departure departure--waiting">
            <i />
            <i />
            <i />
          </li>
        ))}
      </ul>
    </>
  );
}

type Props = {
  ref: Ref<HTMLElement>;
  view: View;
  onChange: Dispatch<SetStateAction<View>>;
  onClear: () => void;
};

function Results({ nights, view, onChange, onClear }: Omit<Props, "ref"> & { nights: Night[] }) {
  const language = useSiteLanguage();
  const t = TOURS_PAGE[language].departures;
  const common = COMMON[language];
  const links = useLinks();
  const list = useRef<HTMLUListElement>(null);
  const tours = useToursQuery().data ?? toursIn(language);
  const { search, order, shown } = view;
  const found = findNights(nights, search, todayInBrasilia());
  const sorted = order === "sky" ? sortBySky(found) : found;
  const best = bestNight(found);
  const searching =
    search.when !== EVERYTHING.when ||
    search.people !== EVERYTHING.people ||
    search.tour !== EVERYTHING.tour;

  // O foco segue para a primeira saída que acabou de aparecer
  function showMore() {
    onChange((current) => ({ ...current, shown: shown + BATCH }));
    requestAnimationFrame(() =>
      list.current?.querySelectorAll<HTMLElement>("h3 a")[shown]?.focus({ preventScroll: true }),
    );
  }

  return (
    <>
      <div className="departures__bar">
        <p role="status">
          {found.length > 0
            ? t.found(found.length, common.people(search.people))
            : searching
              ? t.noneForSearch
              : t.none}
        </p>
        {searching && (
          <button type="button" className="departures__clear" onClick={onClear}>
            {t.clear}
          </button>
        )}
        <div className="departures__order" role="group" aria-label={t.order}>
          {(
            [
              ["date", t.byDate],
              ["sky", t.bestSky],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={order === value}
              onClick={() => onChange((current) => ({ ...current, order: value, shown: BATCH }))}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {found.length > 0 ? (
        <ul ref={list}>
          {sorted.slice(0, shown).map((night) => (
            <Departure
              key={night.id}
              night={night}
              people={search.people}
              place={tours.find(({ slug }) => slug === night.tour.slug)?.place.name}
              best={night === best}
            />
          ))}
        </ul>
      ) : (
        <div className="departures__empty">
          <p>{searching ? t.tryAnother : t.soon}</p>
          <SiteLink to={links.contact} className="btn">
            {common.talk}
          </SiteLink>
        </div>
      )}
      {sorted.length > shown && (
        <button type="button" className="btn departures__more" onClick={showMore}>
          {t.more(Math.min(BATCH, sorted.length - shown))}
        </button>
      )}
    </>
  );
}

export default function Departures({ ref, ...props }: Props) {
  const t = useTexts(TOURS_PAGE).departures;
  const { data, error, isError, isFetching, refetch } = useNextNightsQuery();

  return (
    <section ref={ref} className="departures" aria-labelledby="departures-title">
      <div className="wrap">
        <h2 id="departures-title" className="section-title">
          <Emphasis text={t.title} />
        </h2>
        <div className="departures__list" aria-busy={!data && isFetching}>
          {data ? (
            <Results nights={data} {...props} />
          ) : isError && !isFetching ? (
            <div className="departures__empty" role="alert">
              <LoadError message={t.failed} error={error} onRetry={() => refetch()} />
            </div>
          ) : (
            <Waiting />
          )}
        </div>
      </div>
    </section>
  );
}
