/*
 * O INÍCIO DO CLIENTE: a viagem escolhida na foto grande, a nota do céu dela, o que falta fazer,
 * o calendário e outras noites. Sem escolher nada, vale a próxima viagem.
 */
import { useState } from "react";
import { LineIcon } from "../../components/agency/icons";
import WatchSky from "../../components/agency/WatchSky";
import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { photoUrl } from "../../content/photos";
import { TOURS } from "../../content/tours";
import { useBookingQuery, useBookingsQuery } from "../../hooks/bookings";
import { useNextNightsQuery } from "../../hooks/queries";
import { splitBookings, STATUS_NAMES, waitsAnswer } from "../../lib/bookings";
import { formatHour, formatShortDate, plural, todayInBrasilia } from "../../lib/format";
import type { Booking, Person } from "../../services/types";
import BookingsState from "./BookingsState";
import Calendar from "./Calendar";
import Checklist from "./Checklist";
import OtherNights, { type Filter } from "./OtherNights";
import SkyCard from "./SkyCard";
import Tabs from "./Tabs";
import TripCover from "./TripCover";
import WatchedNights from "./WatchedNights";

function EmptyCover({ first }: { first: boolean }) {
  return (
    <div className="cover">
      <Photo src={photoUrl("ceu-parque")} alt="" />
      <div className="cover__top">
        <h2>
          Sua {first ? "primeira" : "próxima"} <em>noite de estrelas</em>
        </h2>
        <p>Ela ainda não está marcada. Você reserva agora e paga só no dia.</p>
        <SiteLink to={LINKS.tours} className="btn btn--primary">
          Escolher uma noite
        </SiteLink>
      </div>
    </div>
  );
}

type PickerProps = {
  list: Booking[];
  selected?: string;
  empty: string;
  onSelect: (id: string) => void;
};

function TripPicker({ list, selected, empty, onSelect }: PickerProps) {
  if (list.length === 0) return <p className="empty">{empty}</p>;
  return (
    <ul className="trip-picker">
      {list.map(({ id, night, status }) => (
        <li key={id}>
          <button type="button" aria-pressed={id === selected} onClick={() => onSelect(id)}>
            <Photo
              src={photoUrl(
                TOURS.find(({ slug }) => slug === night.tour.slug)?.cover ?? "ceu-parque",
                "mini",
              )}
              alt=""
            />
            <span>
              <b>{night.tour.name}</b>
              <small>
                {status === "choose_date"
                  ? "Data a escolher"
                  : `${formatShortDate(night.date)}, ${formatHour(night.startsAt)}`}
              </small>
              {status !== "confirmed" && (
                <small className={`trip-picker__${status}`}>{STATUS_NAMES[status]}</small>
              )}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function CustomerHome({ me }: { me: Person }) {
  const { data: bookings, error, isError, isFetching, refetch } = useBookingsQuery(me);
  const { data: nights = [] } = useNextNightsQuery();
  const [list, setList] = useState<"next" | "previous">("next");
  const [picked, setPicked] = useState<string>();
  const [day, setDay] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("any");

  const today = todayInBrasilia();
  const groups = splitBookings(bookings ?? [], today);
  const trip = bookings?.find(({ id }) => id === picked) ?? groups.next[0];
  const { data: detail } = useBookingQuery(me, trip?.id ?? "");
  const waiting = trip && waitsAnswer(trip);
  const upcoming = trip && !waiting && groups.next.includes(trip);

  // As noites em que ainda cabe alguém e a pessoa não está
  const mine = new Set(
    bookings
      ?.filter(({ status }) => status !== "cancelled" && status !== "choose_date")
      .map(({ night }) => night.id),
  );
  const open = nights.filter(({ id, freeSeats }) => freeSeats > 0 && !mine.has(id));

  function pickDay(date: string) {
    setDay(date);
    setFilter("day");
    document.getElementById("noites")?.scrollIntoView({ block: "nearest" });
  }

  return (
    <div className="screen screen--home">
      {!bookings ? (
        <div className="cover">
          <Photo src={photoUrl("ceu-parque")} alt="" />
        </div>
      ) : trip ? (
        <TripCover key={trip.id} booking={trip} heading="h2">
          <SiteLink to={LINKS.trip(trip.id)} className="btn btn--primary">
            {waiting ? "Responder à nova data" : "Ver a viagem"}
          </SiteLink>
          {upcoming && (
            <SiteLink to={LINKS.receipt(trip.id)} className="btn">
              Comprovante
            </SiteLink>
          )}
        </TripCover>
      ) : (
        <EmptyCover first={bookings.length === 0} />
      )}
      <div className="screen__side">
        <header className="hello">
          <span className="hello__letter" aria-hidden="true">
            {me.name[0]}
          </span>
          <div>
            <h1>Olá, {me.name.split(" ")[0]}</h1>
            <p>
              {bookings &&
                (groups.next.length > 0
                  ? `Você tem ${plural(groups.next.length, "viagem marcada", "viagens marcadas")}.`
                  : "Que tal marcar uma noite?")}
            </p>
          </div>
          <SiteLink to={LINKS.tours} className="btn btn--primary">
            <LineIcon name="book" />
            Reservar passeio
          </SiteLink>
        </header>
        {!bookings ? (
          <BookingsState failed={isError && !isFetching} error={error} onRetry={refetch} />
        ) : (
          <>
            {upcoming && detail && (
              <SkyCard sky={detail.sky} date={trip.night.date}>
                <SiteLink
                  to={LINKS.trip(trip.id, detail.sky.status === "available" ? "ceu" : undefined)}
                  className="btn"
                >
                  Ver previsão
                </SiteLink>
                <WatchSky night={trip.night} sky={detail.sky} />
              </SkyCard>
            )}
            <div className="home-grid">
              <div>
                <section className="card" aria-labelledby="trips-title">
                  <div className="card__head">
                    <h2 id="trips-title">Minhas viagens</h2>
                    <Tabs
                      label="Mostrar viagens"
                      options={[
                        { value: "next", label: "Próximas" },
                        { value: "previous", label: "Histórico" },
                      ]}
                      selected={list}
                      onSelect={setList}
                    />
                  </div>
                  <TripPicker
                    list={groups[list]}
                    selected={trip?.id}
                    onSelect={setPicked}
                    empty={
                      list === "next"
                        ? "Nenhuma viagem marcada. Os dias com ponto no calendário têm vaga."
                        : "Suas viagens passadas e canceladas vão aparecer aqui."
                    }
                  />
                </section>
                {upcoming && detail && <Checklist booking={detail} />}
              </div>
              <Calendar
                today={today}
                bookings={bookings.filter(({ status }) => status !== "choose_date")}
                nights={open}
                day={filter === "day" ? day : null}
                onTrip={setPicked}
                onDay={pickDay}
              />
            </div>
            <WatchedNights me={me} mine={mine} />
            {open.length > 0 && (
              <OtherNights
                nights={open}
                today={today}
                day={day}
                filter={filter}
                onFilter={setFilter}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}
