/*
 * AS PRÓXIMAS SAÍDAS, com ordem e filtros.
 * O servidor grátis dorme e pode levar 1 minuto para acordar: enquanto isso, a lista guarda o lugar
 * das linhas e explica a espera.
 */
import { useRef } from "react";
import type { Dispatch, Ref, SetStateAction } from "react";
import Moon from "../../components/agency/Moon";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { TOURS } from "../../content/tours";
import { useNextNightsQuery, useToursQuery } from "../../hooks/queries";
import {
  BATCH,
  bestNight,
  EVERYTHING,
  findNights,
  sortBySky,
  type View,
} from "../../lib/departures";
import {
  formatDatePart,
  formatHour,
  formatPrice,
  formatScore,
  plural,
  todayInBrasilia,
} from "../../lib/format";
import { moonName, moonPhase } from "../../lib/moon";
import { LEVEL_DOTS, LEVEL_NAMES } from "../../lib/sky";
import type { Night, NightSky } from "../../services/types";

const ORDERS = [
  { value: "date", label: "Data mais próxima" },
  { value: "sky", label: "Melhor céu" },
] as const;

function Score({ sky }: { sky: NightSky }) {
  if (sky.status !== "available") {
    return (
      <span className="departure__no-score">
        {sky.status === "too_early" ? "Nota do céu 7 dias antes" : "Previsão fora do ar"}
      </span>
    );
  }
  return (
    <span className={`score score--${sky.level}`}>
      <i className={LEVEL_DOTS[sky.level]} aria-hidden="true" />
      <b>{formatScore(sky.score)}</b> <span>{LEVEL_NAMES[sky.level]}</span>
    </span>
  );
}

type DepartureProps = { night: Night; people: number; place?: string; best: boolean };

function Departure({ night, people, place, best }: DepartureProps) {
  const { date, startsAt, seats, tour, sky } = night;
  const phase = moonPhase(date);
  const longDate = formatDatePart(date, { weekday: "long", day: "numeric", month: "long" });

  return (
    <li className="departure">
      <p className="departure__day">
        <b>{Number(date.slice(8))}</b>
        <span>
          {formatDatePart(date, { month: "short" })}
          <br />
          {formatDatePart(date, { weekday: "short" })}
        </span>
      </p>
      <div className="departure__tour">
        <h3>
          <SiteLink to={LINKS.tour(tour.slug)}>{tour.name}</SiteLink>
        </h3>
        <p>
          {formatHour(startsAt)}
          {place && `, ${place}`}
        </p>
      </div>
      <div className="departure__sky">
        <Score sky={sky} />
        <span className="departure__moon">
          <Moon phase={phase} size={16} />
          {moonName(phase)}
          {best && <b>Melhor céu</b>}
        </span>
      </div>
      <p className="departure__price">
        <b>{formatPrice(tour.priceCents * people)}</b>
        <span className={seats <= 2 ? "departure__few" : undefined}>
          {seats === 1 ? "Última vaga" : `${seats} vagas`}
        </span>
      </p>
      <SiteLink
        to={LINKS.chooseNight(tour.slug, date, people)}
        className="btn btn--primary"
        aria-label={`Reservar ${tour.name}, ${longDate}`}
      >
        Reservar
      </SiteLink>
    </li>
  );
}

function Waiting() {
  return (
    <>
      <p className="departures__bar" role="status">
        Buscando as próximas saídas… Se for a primeira visita do dia, pode levar até 1 minuto.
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
  const list = useRef<HTMLUListElement>(null);
  const tours = useToursQuery().data ?? TOURS;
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
            ? `${plural(found.length, "saída", "saídas")} com vaga para ${plural(search.people, "pessoa", "pessoas")}`
            : searching
              ? "Nenhuma saída com esses filtros"
              : "Nenhuma saída marcada agora"}
        </p>
        {searching && (
          <button type="button" className="departures__clear" onClick={onClear}>
            Limpar busca
          </button>
        )}
        <div className="departures__order" role="group" aria-label="Ordenar saídas">
          {ORDERS.map(({ value, label }) => (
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
          <p>
            {searching
              ? "Tente outra data ou menos pessoas. Para grupos maiores, a gente monta uma noite só para vocês."
              : "As próximas datas aparecem aqui assim que a agência marcar."}
          </p>
          <SiteLink to={LINKS.contact} className="btn">
            Falar com a agência
          </SiteLink>
        </div>
      )}
      {sorted.length > shown && (
        <button type="button" className="btn departures__more" onClick={showMore}>
          Ver mais {Math.min(BATCH, sorted.length - shown)}
        </button>
      )}
    </>
  );
}

export default function Departures({ ref, ...props }: Props) {
  const { data, isError, isFetching, refetch } = useNextNightsQuery();

  return (
    <section ref={ref} className="departures" aria-labelledby="departures-title">
      <div className="wrap">
        <h2 id="departures-title" className="section-title">
          Próximas <em>saídas</em>
        </h2>
        <div className="departures__list" aria-busy={!data && isFetching}>
          {data ? (
            <Results nights={data} {...props} />
          ) : isError && !isFetching ? (
            <div className="departures__empty" role="alert">
              <p>Não conseguimos buscar as datas agora.</p>
              <button type="button" className="btn" onClick={() => refetch()}>
                Tentar de novo
              </button>
            </div>
          ) : (
            <Waiting />
          )}
        </div>
      </div>
    </section>
  );
}
