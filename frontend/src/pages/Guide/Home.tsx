/*
 * O INÍCIO DO GUIA: a próxima saída, o que pede atenção e as noites que vêm.
 */
import { useState } from "react";
import Photo from "../../components/agency/Photo";
import Score from "../../components/agency/Score";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { photoUrl } from "../../content/photos";
import { TOURS } from "../../content/tours";
import { useGuideHomeQuery } from "../../hooks/guide";
import { greeting } from "../../lib/agenda";
import { countdown } from "../../lib/bookings";
import {
  addDays,
  formatHour,
  formatShortDate,
  formatTime,
  plural,
  todayInBrasilia,
} from "../../lib/format";
import type { GuideHome, GuideNight, Person } from "../../services/types";
import TripSky from "../Account/TripSky";
import OfficePage from "../Office/OfficePage";
import OfficeState from "../Office/OfficeState";
import Seats from "../Office/Seats";
import RedLight from "./RedLight";
import "./guide.css";

const tourOf = (night: GuideNight) => TOURS.find(({ slug }) => slug === night.tour.slug);

function NextNight({ night }: { night: GuideNight }) {
  const tour = tourOf(night);
  return (
    <section className="next-night" aria-labelledby="next-night">
      <Photo src={photoUrl(tour?.photo.file ?? "via-lactea")} alt="" />
      <div className="next-night__top">
        <b className="next-night__when">
          {Date.parse(night.startsAt) <= Date.now()
            ? "Acontecendo"
            : countdown(night.date, todayInBrasilia())}
        </b>
        {night.sky && <Score sky={night.sky} />}
      </div>
      <div>
        <p>Sua próxima saída</p>
        <h2 id="next-night">{night.tour.name}</h2>
        <p>
          {formatShortDate(night.date)}, às {formatHour(night.startsAt)}.
          {tour && ` ${tour.meeting.place}.`}
        </p>
        <div className="next-night__foot">
          <SiteLink to={LINKS.night(night.id)} className="btn btn--primary">
            Abrir a noite
          </SiteLink>
          <Seats taken={night.takenSeats} total={night.seats} unit="vagas" />
        </div>
      </div>
    </section>
  );
}

type Task = { id: string; to: string; tone: "poor" | "fair"; title: string; text: string };

function listTasks({ nights, toReport }: GuideHome): Task[] {
  const [next] = nights;
  const left = next ? next.prep.total - next.prep.done : 0;
  return [
    ...nights
      .filter(({ skyAlert }) => skyAlert)
      .map(({ id, date, takenSeats }) => ({
        id: `sky-${id}`,
        to: LINKS.night(id),
        tone: "poor" as const,
        title: `Céu ruim em ${formatShortDate(date)}`,
        text: `${plural(takenSeats, "pessoa reservada", "pessoas reservadas")}. Combine com a dona, ou remarque.`,
      })),
    ...toReport.map(({ id, date, tour }) => ({
      id: `report-${id}`,
      to: `${LINKS.night(id)}&parte=relatorio`,
      tone: "fair" as const,
      title: `Falta o relatório de ${formatShortDate(date)}`,
      text: tour,
    })),
    ...(next && left > 0 && Date.parse(next.startsAt) > Date.now()
      ? [
          {
            id: "prep",
            to: `${LINKS.night(next.id)}&parte=preparo`,
            tone: "fair" as const,
            title: "Conferir o material",
            text: `${next.prep.done} de ${next.prep.total} itens prontos para ${formatShortDate(next.date)}`,
          },
        ]
      : []),
  ];
}

const SHOWN = 6;

function Tasks({ home }: { home: GuideHome }) {
  const tasks = listTasks(home);
  return (
    <section className="card">
      <h2>Precisa de você</h2>
      {tasks.length === 0 && (
        <p className="empty">Tudo em dia. Bom descanso até a próxima noite.</p>
      )}
      <ul className="decisions">
        {tasks.slice(0, SHOWN).map(({ id, to, tone, title, text }) => (
          <li key={id}>
            <SiteLink to={to}>
              <i className={`dot-${tone}`} aria-hidden="true" />
              <span>
                <b>{title}</b>
                <small>{text}</small>
              </span>
              <span aria-hidden="true">→</span>
            </SiteLink>
          </li>
        ))}
      </ul>
      {tasks.length > SHOWN && <p className="empty">E mais {tasks.length - SHOWN}.</p>}
    </section>
  );
}

function Upcoming({ nights }: { nights: GuideNight[] }) {
  const [all, setAll] = useState(false);
  return (
    <section className="card">
      <h2>Próximas saídas</h2>
      {nights.length === 0 && (
        <p className="empty">Nenhuma outra noite na sua agenda por enquanto.</p>
      )}
      <ul className="week">
        {(all ? nights : nights.slice(0, SHOWN)).map(
          ({ id, date, startsAt, tour, sky, takenSeats, seats, swapWaiting }) => (
            <li key={id}>
              <span className="two-lines">
                <b>{formatShortDate(date)}</b>
                <small>{formatHour(startsAt)}</small>
              </span>
              <span className="two-lines">
                <SiteLink to={LINKS.night(id)}>{tour.name}</SiteLink>
                {swapWaiting && <small>Troca pedida, esperando a dona</small>}
              </span>
              {sky && <Score sky={sky} />}
              <Seats taken={takenSeats} total={seats} />
            </li>
          ),
        )}
      </ul>
      {!all && nights.length > SHOWN && (
        <button type="button" className="btn" onClick={() => setAll(true)}>
          Ver as {nights.length}
        </button>
      )}
    </section>
  );
}

function weekText(nights: GuideNight[]): string {
  const end = addDays(todayInBrasilia(), 7);
  const week = nights.filter(({ date }) => date < end);
  if (week.length === 0) return "Nenhuma saída nos próximos 7 dias.";
  const people = week.reduce((sum, { takenSeats }) => sum + takenSeats, 0);
  return `${plural(week.length, "saída", "saídas")} e ${plural(people, "pessoa", "pessoas")} nos próximos 7 dias.`;
}

export default function GuideHomePage({ me }: { me: Person }) {
  const { data, error, isError, isFetching, refetch } = useGuideHomeQuery(me);
  const hour = Number(formatTime(new Date().toISOString()).slice(0, 2));
  const next = data?.nights[0];
  const tour = next && tourOf(next);

  return (
    <OfficePage
      title={`${greeting(hour)}, ${me.name.split(" ")[0]}`}
      subtitle={data ? weekText(data.nights) : "Suas noites, o grupo e o céu."}
      action={<RedLight />}
    >
      {!data ? (
        <OfficeState failed={isError && !isFetching} error={error} onRetry={refetch} />
      ) : (
        <>
          <div className="office-pair">
            {next ? (
              <NextNight night={next} />
            ) : (
              <section className="card">
                <h2>Sua próxima saída</h2>
                <p className="empty">Quando a dona marcar uma noite para você, ela aparece aqui.</p>
              </section>
            )}
            <div className="office-stack">
              <Tasks home={data} />
              {next && tour && next.sky?.status === "available" && (
                <div className="card">
                  <TripSky place={tour.place} date={next.date} />
                </div>
              )}
            </div>
          </div>
          <Upcoming nights={data.nights.slice(1)} />
        </>
      )}
    </OfficePage>
  );
}
