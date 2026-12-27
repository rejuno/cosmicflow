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
import { LINKS } from "../../content/links";
import { withChoice } from "../../lib/bookingChoice";
import { bestNight } from "../../lib/departures";
import {
  formatDatePart,
  formatHour,
  formatLongDate,
  formatPrice,
  formatScore,
  plural,
} from "../../lib/format";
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
  const { date, freeSeats, sky } = night;
  const fits = freeSeats >= people;
  const score = sky.status === "available" ? formatScore(sky.score) : null;
  const detail = !fits
    ? freeSeats === 0
      ? "lotada"
      : `só ${plural(freeSeats, "vaga", "vagas")}`
    : (score ?? (sky.status === "too_early" ? "sem nota" : "sem previsão"));

  return (
    <label className="night-option">
      <input
        type="radio"
        name="night"
        checked={checked}
        disabled={!fits}
        onChange={onChange}
        aria-label={`${formatLongDate(date)}, ${fits && score ? `nota do céu ${score}` : detail}`}
      />
      <span>{formatDatePart(date, { weekday: "short" })}</span>
      <b>
        {Number(date.slice(8))} {formatDatePart(date, { month: "short" })}
      </b>
      <small>
        {fits && sky.status === "available" && (
          <i className={LEVEL_DOTS[sky.level]} aria-hidden="true" />
        )}
        {detail}
        {best && " melhor"}
      </small>
    </label>
  );
}

function Summary({ night, people, slug }: { night: Night; people: number; slug: string }) {
  const { date, startsAt, freeSeats, sky, tour } = night;
  const phase = moonPhase(date);
  return (
    <>
      <div className="booking__choice" role="status">
        <Moon phase={phase} size={34} />
        <p>
          <b>
            {formatLongDate(date)}, {formatHour(startsAt)}
          </b>
          {moonName(phase)}. {moonHint(phase)}.{" "}
          {freeSeats === 1 ? "Última vaga" : `${freeSeats} vagas`}.
          {sky.status === "too_early" && " A nota do céu sai 7 dias antes."}
        </p>
      </div>
      <WatchSky
        key={night.id}
        night={night}
        sky={sky}
        signIn={withChoice(LINKS.signIn, { tour: slug, date, people })}
      />
      <p className="booking__total">
        <span>Total no dia</span>
        <b>{formatPrice(tour.priceCents * people)}</b>
      </p>
      <SiteLink
        to={withChoice(LINKS.book, { tour: slug, date, people })}
        className="btn btn--primary"
      >
        Reservar esta noite
      </SiteLink>
      <p className="booking__note">Você não paga nada agora. Cancele grátis até 48h antes.</p>
    </>
  );
}

function Ready({ slug, nights, selected, linked, people, maxPeople, onChoose }: Props) {
  const [showAll, setShowAll] = useState(false);

  if (nights.length === 0) {
    return (
      <>
        <p className="booking__empty">Sem datas abertas agora.</p>
        <SiteLink to={LINKS.contact} className="btn">
          Falar com a agência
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
        <p className="booking__empty">Todas as noites abertas estão lotadas.</p>
        <SiteLink to={LINKS.contact} className="btn">
          Falar com a agência
        </SiteLink>
      </>
    );
  }

  return (
    <>
      <div className="booking__people">
        <span id="people-label">Pessoas</span>
        <div role="group" aria-labelledby="people-label">
          <button
            type="button"
            aria-label="Menos uma pessoa"
            disabled={people <= 1}
            onClick={() => onChoose({ people: people - 1 })}
          >
            −
          </button>
          <output aria-live="polite">{people}</output>
          <button
            type="button"
            aria-label="Mais uma pessoa"
            disabled={people >= maxPeople}
            onClick={() => onChoose({ people: people + 1 })}
          >
            +
          </button>
        </div>
      </div>
      <fieldset className="booking__nights">
        <legend>Escolha a noite</legend>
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
            Ver mais {plural(nights.length - visible.length, "data", "datas")}
          </button>
        )}
      </fieldset>
      <Summary night={selected} people={people} slug={slug} />
    </>
  );
}

export default function Booking(props: Props) {
  const { ref, price, status, error, onRetry } = props;
  return (
    <aside ref={ref} id="reservar" className="booking" aria-label="Reservar">
      <p>{price}</p>
      {status === "ready" && <Ready {...props} />}
      {status === "loading" && (
        <div className="booking__waiting" role="status">
          <p>Buscando as noites… Se for a primeira visita do dia, pode levar até 1 minuto.</p>
          <div aria-hidden="true">
            {Array.from({ length: FIRST_NIGHTS }, (_, i) => (
              <i key={i} />
            ))}
          </div>
        </div>
      )}
      {status === "error" && (
        <div className="booking__empty" role="alert">
          <LoadError
            message="Não conseguimos buscar as noites agora."
            error={error}
            onRetry={onRetry}
          />
        </div>
      )}
    </aside>
  );
}
