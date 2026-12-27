// MINHAS VIAGENS: as próximas e o histórico, cada uma com o caminho para a página dela
import { useState } from "react";
import { Navigate } from "react-router";
import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import { findGuide } from "../../content/guides";
import { LINKS } from "../../content/links";
import { photoUrl } from "../../content/photos";
import { TOURS } from "../../content/tours";
import { useBookingsQuery } from "../../hooks/bookings";
import { useAccount } from "../../hooks/useAccount";
import { useGuideProfile } from "../../hooks/useGuideProfile";
import { splitBookings, STATUS_NAMES } from "../../lib/bookings";
import {
  formatHour,
  formatPrice,
  formatShortDate,
  plural,
  todayInBrasilia,
} from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import type { Booking } from "../../services/types";
import BookingsState from "./BookingsState";
import Tabs from "./Tabs";
import "./account.css";

export const meta = () =>
  agencyMeta({
    title: "Minhas viagens · Trilha Celeste",
    description: "Suas noites reservadas na Chapada dos Veadeiros.",
    image: "ceu-parque",
  });

function TripRow({ booking }: { booking: Booking }) {
  const { id, night, people, status, totalCents } = booking;
  const cover = TOURS.find(({ slug }) => slug === night.tour.slug)?.cover ?? "ceu-parque";
  const profile = useGuideProfile(findGuide(night.guide.name));
  return (
    <li>
      <SiteLink to={LINKS.trip(id)} className="trip-row">
        <Photo src={photoUrl(cover, "mini")} alt="" />
        <span className="trip-row__name">
          <b>{night.tour.name}</b>
          <small>{night.place.name}</small>
        </span>
        <span>
          <small>Data</small>
          {status === "choose_date"
            ? "A escolher"
            : `${formatShortDate(night.date)}, ${formatHour(night.startsAt)}`}
        </span>
        <span className="trip-row__extra" {...profile.hover}>
          <small>Guia</small>
          {night.guide.name}
        </span>
        <span className="trip-row__extra">
          <small>{plural(people, "pessoa", "pessoas")}</small>
          {formatPrice(totalCents)}
        </span>
        <span className={`status status--${status}`}>{STATUS_NAMES[status]}</span>
      </SiteLink>
      {profile.element}
    </li>
  );
}

export default function Trips() {
  const { me } = useAccount();
  const { data: bookings, error, isError, isFetching, refetch } = useBookingsQuery(me);
  const [list, setList] = useState<"next" | "previous">("next");
  if (me.role !== "customer") return <Navigate to={LINKS.account} replace />;

  const groups = splitBookings(bookings ?? [], todayInBrasilia());
  return (
    <div className="screen screen--banner">
      <Photo src={photoUrl("tripe-via-lactea")} alt="" className="screen__banner" />
      <div className="screen__side">
        <header className="screen__title">
          <h1>Minhas viagens</h1>
          <p>Próximas noites e tudo o que você já viveu com a gente.</p>
        </header>
        {!bookings ? (
          <BookingsState failed={isError && !isFetching} error={error} onRetry={refetch} />
        ) : (
          <>
            <Tabs
              label="Mostrar viagens"
              options={[
                { value: "next", label: `Próximas (${groups.next.length})` },
                { value: "previous", label: `Histórico (${groups.previous.length})` },
              ]}
              selected={list}
              onSelect={setList}
            />
            {groups[list].length > 0 ? (
              <ul className="trip-rows">
                {groups[list].map((booking) => (
                  <TripRow key={booking.id} booking={booking} />
                ))}
              </ul>
            ) : (
              <div className="card">
                <p>
                  {list === "next"
                    ? "Nenhuma viagem marcada."
                    : "Suas viagens passadas e canceladas vão aparecer aqui."}
                </p>
                <SiteLink to={LINKS.tours} className="btn btn--primary">
                  Reservar passeio
                </SiteLink>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
