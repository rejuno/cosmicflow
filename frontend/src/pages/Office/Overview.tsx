/*
 * A VISÃO GERAL DA DONA: os números, a próxima saída e o que pede uma decisão.
 * As contas e o que precisa de decisão vêm prontos do servidor.
 */
import { useState } from "react";
import Face from "../../components/agency/Face";
import Photo from "../../components/agency/Photo";
import Score from "../../components/agency/Score";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { photoUrl } from "../../content/photos";
import { TOURS } from "../../content/tours";
import { useOverviewQuery } from "../../hooks/agenda";
import { greeting } from "../../lib/agenda";
import { countdown } from "../../lib/bookings";
import {
  capitalize,
  formatHour,
  formatLongDate,
  formatPercent,
  formatPrice,
  formatScore,
  formatShortDate,
  formatTime,
  plural,
  todayInBrasilia,
} from "../../lib/format";
import type { AgendaNight, Overview as Data, Person } from "../../services/types";
import NewNight from "./NewNight";
import OfficePage from "./OfficePage";
import OfficeState from "./OfficeState";
import Seats from "./Seats";

const people = (count: number) => plural(count, "pessoa", "pessoas");

function Numbers({ numbers }: { numbers: Data["numbers"] }) {
  const { nights, seats, takenSeats, toReceiveCents, weekNights, weekPeople } = numbers;
  const list = [
    {
      name: "A receber em 30 dias",
      value: formatPrice(toReceiveCents),
      note: "Pago no local, no dia do passeio",
    },
    {
      name: "Vagas reservadas em 30 dias",
      value: formatPercent(seats ? takenSeats / seats : 0),
      note: `${takenSeats} de ${seats} vagas, em ${plural(nights, "noite", "noites")}`,
    },
    {
      name: "Pessoas em 7 dias",
      value: weekPeople,
      note: plural(weekNights, "saída na agenda", "saídas na agenda"),
    },
  ];
  return (
    <dl className="numbers">
      {list.map(({ name, value, note }) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
          <dd className="numbers__note">{note}</dd>
        </div>
      ))}
    </dl>
  );
}

function NextNight({ night }: { night: AgendaNight | null }) {
  if (!night) {
    return (
      <section className="card">
        <h2>Próxima saída</h2>
        <p className="empty">Quando alguém reservar, a noite aparece aqui.</p>
      </section>
    );
  }
  const tour = TOURS.find(({ slug }) => slug === night.tour.slug);
  return (
    <section className="next-night" aria-labelledby="next-night">
      <Photo src={photoUrl(tour?.photo.file ?? "via-lactea")} alt="" />
      <div className="next-night__top">
        <b className="next-night__when">{countdown(night.date, todayInBrasilia())}</b>
        {night.sky && <Score sky={night.sky} />}
      </div>
      <div>
        <p>Próxima saída</p>
        <h2 id="next-night">
          <SiteLink to={LINKS.night(night.id)}>{night.tour.name}</SiteLink>
        </h2>
        <p>
          {formatShortDate(night.date)}, às {formatHour(night.startsAt)}.
          {tour && ` ${tour.meeting.place}.`}
        </p>
        <div className="next-night__foot">
          <span className="next-night__guide">
            <Face name={night.guide.name} />
            {night.guide.name}
          </span>
          <Seats taken={night.takenSeats} total={night.seats} unit="vagas" />
        </div>
      </div>
    </section>
  );
}

function decisionText({ kind, night }: Data["decisions"][number]) {
  const day = formatShortDate(night.date);
  const free = night.seats - night.takenSeats;
  const score = night.sky?.status === "available" ? formatScore(night.sky.score) : "";
  return kind === "closed_sky"
    ? {
        title: `Céu ruim em ${day}`,
        text: `${night.tour.name}, ${people(night.takenSeats)}. Nota do céu: ${score}.`,
      }
    : {
        title: `Poucas reservas em ${day}`,
        text: `${night.tour.name}, ${plural(free, "vaga livre", "vagas livres")}. Nota do céu: ${score}.`,
      };
}

const SHOWN = 5;

type DecisionsProps = {
  list: Data["decisions"];
  toCheck: number;
  waiting: number;
  skyLate: boolean;
  swaps: Data["swaps"];
  issues: Data["issues"];
};

function Decisions(props: DecisionsProps) {
  const { list, toCheck, waiting, skyLate, swaps, issues } = props;
  const others = toCheck + waiting + swaps.length + issues.length;
  return (
    <section className="card">
      <h2>Precisa de você</h2>
      {list.length === 0 && others === 0 && !skyLate && (
        <p className="empty">Tudo em dia: nenhuma decisão esperando por você.</p>
      )}
      <ul className="decisions">
        {skyLate && (
          <li>
            <SiteLink to={LINKS.sky}>
              <i className="dot-fair" aria-hidden="true" />
              <span>
                <b>O robô do céu está atrasado</b>
                <small>Ele não confere a previsão há mais de um dia.</small>
              </span>
              <span aria-hidden="true">→</span>
            </SiteLink>
          </li>
        )}
        {swaps.map(({ guide, night }) => (
          <li key={`swap-${night.id}`}>
            <SiteLink to={LINKS.night(night.id)}>
              <i className="dot-poor" aria-hidden="true" />
              <span>
                <b>
                  {guide.split(" ")[0]} pediu troca em {formatShortDate(night.date)}
                </b>
                <small>{night.tour}</small>
              </span>
              <span aria-hidden="true">→</span>
            </SiteLink>
          </li>
        ))}
        {waiting > 0 && (
          <li>
            <SiteLink to={LINKS.bookingsWaiting}>
              <i className="dot-fair" aria-hidden="true" />
              <span>
                <b>{plural(waiting, "cliente não respondeu", "clientes não responderam")}</b>
                <small>A noite deles foi cancelada ou mudou de data.</small>
              </span>
              <span aria-hidden="true">→</span>
            </SiteLink>
          </li>
        )}
        {toCheck > 0 && (
          <li>
            <SiteLink to={LINKS.bookingsToCheck}>
              <i className="dot-fair" aria-hidden="true" />
              <span>
                <b>{plural(toCheck, "reserva para conferir", "reservas para conferir")}</b>
                <small>A noite passou, sem pagamento nem falta marcada.</small>
              </span>
              <span aria-hidden="true">→</span>
            </SiteLink>
          </li>
        )}
        {list.slice(0, SHOWN).map((decision) => {
          const { title, text } = decisionText(decision);
          return (
            <li key={decision.night.id}>
              <SiteLink to={LINKS.night(decision.night.id)}>
                <i
                  className={decision.kind === "closed_sky" ? "dot-poor" : "dot-fair"}
                  aria-hidden="true"
                />
                <span>
                  <b>{title}</b>
                  <small>{text}</small>
                </span>
                <span aria-hidden="true">→</span>
              </SiteLink>
            </li>
          );
        })}
        {issues.map(({ guide, text, night }) => (
          <li key={`issue-${night.id}`}>
            <SiteLink to={LINKS.night(night.id)}>
              <i className="dot-fair" aria-hidden="true" />
              <span>
                <b>
                  {guide.split(" ")[0]} contou de {formatShortDate(night.date)}
                </b>
                <small>{text}</small>
              </span>
              <span aria-hidden="true">→</span>
            </SiteLink>
          </li>
        ))}
      </ul>
      {list.length > SHOWN && <p className="empty">E mais {list.length - SHOWN}.</p>}
    </section>
  );
}

function Week({ nights }: { nights: AgendaNight[] }) {
  return (
    <section className="card">
      <div className="card__head">
        <h2>Próximos 7 dias</h2>
        <SiteLink to={LINKS.agenda} className="link">
          Ver a agenda
        </SiteLink>
      </div>
      {nights.length === 0 && <p className="empty">Nenhuma saída marcada nesta semana.</p>}
      <ul className="week">
        {nights.map(({ id, date, startsAt, tour, guide, sky, takenSeats, seats }) => (
          <li key={id}>
            <span className="two-lines">
              <b>{formatShortDate(date)}</b>
              <small>{formatHour(startsAt)}</small>
            </span>
            <span className="two-lines">
              <SiteLink to={LINKS.night(id)}>{tour.name}</SiteLink>
              <small>{guide.name}</small>
            </span>
            {sky && <Score sky={sky} />}
            <Seats taken={takenSeats} total={seats} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Overview({ me }: { me: Person }) {
  const { data, error, isError, isFetching, refetch } = useOverviewQuery(me);
  const [opening, setOpening] = useState(false);
  const hour = Number(formatTime(new Date().toISOString()).slice(0, 2));

  return (
    <OfficePage
      title={`${greeting(hour)}, ${me.name.split(" ")[0]}`}
      subtitle={capitalize(formatLongDate(todayInBrasilia()))}
      action={
        <button type="button" className="btn btn--primary" onClick={() => setOpening(true)}>
          Abrir nova noite
        </button>
      }
    >
      {opening && <NewNight me={me} onClose={() => setOpening(false)} />}
      {!data ? (
        <OfficeState failed={isError && !isFetching} error={error} onRetry={refetch} />
      ) : (
        <>
          <Numbers numbers={data.numbers} />
          <div className="office-pair">
            <NextNight night={data.next} />
            <Decisions
              list={data.decisions}
              toCheck={data.toCheck}
              waiting={data.waiting}
              skyLate={data.skyLate}
              swaps={data.swaps}
              issues={data.issues}
            />
          </div>
          <Week nights={data.week} />
        </>
      )}
    </OfficePage>
  );
}
