/*
 * A PÁGINA DE UMA VIAGEM: roteiro, preparar, céu e reserva. O endereço tem o id e a aba aberta.
 * O servidor só entrega a reserva da própria pessoa; para as outras, responde que ela não existe.
 */
import LoadError from "../../components/agency/LoadError";
import { Navigate, useSearchParams } from "react-router";
import { CheckIcon } from "../../components/agency/icons";
import WatchSky from "../../components/agency/WatchSky";
import Photo from "../../components/agency/Photo";
import Schedule from "../../components/agency/Schedule";
import SiteLink from "../../components/agency/SiteLink";
import { findGuide } from "../../content/guides";
import { INCLUDED } from "../../content/included";
import { LINKS } from "../../content/links";
import { photoUrl } from "../../content/photos";
import { TOURS, type TourContent } from "../../content/tours";
import { useBookingQuery, useCancelBooking } from "../../hooks/bookings";
import { useAccount } from "../../hooks/useAccount";
import { useGuideProfile } from "../../hooks/useGuideProfile";
import { bookingCode, waitsAnswer } from "../../lib/bookings";
import { calendarFile, downloadCalendarFile } from "../../lib/calendarFile";
import {
  addMinutes,
  formatHour,
  formatLongDate,
  formatPrice,
  plural,
  toBrasiliaDate,
} from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import { ApiError } from "../../services/api";
import type { BookingDetail, Person } from "../../services/types";
import CancelTrip from "./CancelTrip";
import Prepare from "./Prepare";
import SkyCard from "./SkyCard";
import Tabs from "./Tabs";
import TripOffer from "./TripOffer";
import TripCover from "./TripCover";
import TripSky from "./TripSky";
import "./account.css";

export const meta = () =>
  agencyMeta({
    title: "Sua viagem · Trilha Celeste",
    description: "Roteiro, previsão do céu e os dados da sua noite.",
    image: "ceu-parque",
  });

type Part = "roteiro" | "preparar" | "ceu" | "reserva";

function Plan({ booking, tour }: { booking: BookingDetail; tour: TourContent }) {
  const { night } = booking;
  const guide = findGuide(night.guide.name);
  const profile = useGuideProfile(guide);
  const map = `https://www.google.com/maps/search/?${new URLSearchParams({
    api: "1",
    query: `${tour.meeting.place}, ${night.place.city}`,
  })}`;

  return (
    <>
      <section className="panel" aria-labelledby="schedule-title">
        <h2 id="schedule-title">Roteiro da noite</h2>
        <Schedule items={tour.schedule} startsAt={night.startsAt} />
      </section>
      <div className="panels">
        {guide && (
          <section className="panel" aria-labelledby="guide-title">
            <h2 id="guide-title">Quem guia você</h2>
            <div className="trip-guide">
              <Photo {...profile.hover} src={photoUrl(guide.face, "mini")} alt="" />
              <div>
                <h3>{guide.name}</h3>
                <p>{guide.about}</p>
                <button type="button" className="link" {...profile.hover} onClick={profile.open}>
                  Ver perfil completo
                </button>
              </div>
            </div>
            {profile.element}
          </section>
        )}
        <section className="panel" aria-labelledby="meeting-title">
          <h2 id="meeting-title">Ponto de encontro</h2>
          <p>
            <b>{tour.meeting.place}</b>
            <br />
            {tour.meeting.text}
          </p>
          <a className="btn" href={map} target="_blank" rel="noreferrer">
            Abrir no mapa
          </a>
        </section>
        <section className="panel" aria-labelledby="included-title">
          <h2 id="included-title">O que está incluído</h2>
          <ul className="trip-included">
            {INCLUDED.map(({ label }) => (
              <li key={label}>
                <CheckIcon />
                {label}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}

type SummaryProps = {
  booking: BookingDetail;
  tour?: TourContent;
  active: boolean;
  cancel: ReturnType<typeof useCancelBooking>;
};

function Summary({ booking, tour, active, cancel }: SummaryProps) {
  const { night, people, unitPriceCents, totalCents, travelers, status, createdAt } = booking;
  return (
    <>
      <section className="panel" aria-labelledby="summary-title">
        <h2 id="summary-title">Resumo</h2>
        <dl className="rows">
          <div>
            <dt>Data</dt>
            <dd>{status === "choose_date" ? "A escolher" : formatLongDate(night.date)}</dd>
          </div>
          {status !== "choose_date" && (
            <div>
              <dt>Encontro</dt>
              <dd>{formatHour(night.startsAt)}</dd>
            </div>
          )}
          {tour && (
            <div>
              <dt>Duração</dt>
              <dd>{tour.duration}</dd>
            </div>
          )}
          <div>
            <dt>Sua reserva</dt>
            <dd>{plural(people, "pessoa", "pessoas")}</dd>
          </div>
          {travelers.length > 0 && (
            <div>
              <dt>Quem vai</dt>
              <dd>{travelers.join(", ")}</dd>
            </div>
          )}
          <div>
            <dt>Reservada em</dt>
            <dd>{formatLongDate(toBrasiliaDate(createdAt))}</dd>
          </div>
        </dl>
      </section>
      <div className="panels">
        <section className="panel" aria-labelledby="payment-title">
          <h2 id="payment-title">Pagamento</h2>
          <dl className="rows">
            <div>
              <dt>
                {plural(people, "pessoa", "pessoas")} × {formatPrice(unitPriceCents)}
              </dt>
              <dd>{formatPrice(totalCents)}</dd>
            </div>
          </dl>
          <p>
            {status === "cancelled"
              ? "Reserva cancelada. Nada foi cobrado."
              : "O pagamento é no dia, com o guia, em dinheiro, Pix ou cartão."}
          </p>
        </section>
        {active && <CancelTrip booking={booking} cancel={cancel} />}
      </div>
    </>
  );
}

function TripView({ me, booking }: { me: Person; booking: BookingDetail }) {
  const [params, setParams] = useSearchParams();
  const cancel = useCancelBooking(me);
  const { night, status, cancellation, cancelReason, sky } = booking;
  const tour = TOURS.find(({ slug }) => slug === night.tour.slug);
  const active = status !== "cancelled" && cancellation.answer !== "started";

  const waiting = waitsAnswer(booking);
  const choosing = status === "choose_date"; // sem data, não há roteiro nem céu para mostrar

  const parts = [
    !choosing && tour && ({ value: "roteiro", label: "Roteiro" } as const),
    active && !choosing && ({ value: "preparar", label: "Preparar" } as const),
    active &&
      !choosing &&
      tour &&
      sky.status === "available" &&
      ({ value: "ceu", label: "Céu" } as const),
    { value: "reserva", label: "Reserva" } as const,
  ].filter((part) => part !== undefined && part !== false);
  const part = parts.find(({ value }) => value === params.get("parte"))?.value ?? parts[0].value;

  // replace: voltar no navegador sai da viagem, em vez de passar por cada aba
  function open(value: Part) {
    const next = new URLSearchParams(params);
    next.set("parte", value);
    setParams(next, { replace: true, preventScrollReset: true });
  }

  function addToCalendar() {
    const minutes = tour?.schedule.at(-1)?.after ?? 120;
    const content = calendarFile(
      {
        id: booking.id,
        title: night.tour.name,
        place: tour ? `${tour.meeting.place}, ${night.place.city}` : night.place.city,
        description: `Reserva ${bookingCode(booking.id)}.${tour ? ` Levar: ${tour.bring}` : ""}`,
        start: night.startsAt,
        end: addMinutes(night.startsAt, minutes),
      },
      new Date().toISOString(),
    );
    downloadCalendarFile(`trilha-celeste-${night.date}.ics`, content);
  }

  return (
    <div className="screen screen--trip">
      <TripCover booking={booking} heading="h1">
        {waiting ? null : active ? (
          <>
            <SiteLink to={LINKS.receipt(booking.id)} className="btn btn--primary">
              Ver comprovante
            </SiteLink>
            <button type="button" className="btn" onClick={addToCalendar}>
              Pôr na agenda
            </button>
          </>
        ) : (
          <SiteLink to={LINKS.tours} className="btn btn--primary">
            {status === "cancelled" ? "Marcar outra data" : "Viajar de novo"}
          </SiteLink>
        )}
      </TripCover>
      <div className="screen__side">
        <div>
          <div className="trip-head">
            <SiteLink to={LINKS.trips} className="link">
              ← Minhas viagens
            </SiteLink>
            <span>Reserva {bookingCode(booking.id)}</span>
          </div>
          <div role="status">
            {status === "cancelled" && (
              <div className="card">
                <h2>Viagem cancelada</h2>
                <p>
                  {cancelReason === "sky" ? "Foi por causa da previsão do céu. " : ""}
                  {cancelReason === "agency" ? "A agência cancelou a seu pedido. " : ""}
                  Sua vaga voltou para a agenda, e nada foi cobrado.
                </p>
              </div>
            )}
          </div>
        </div>
        {waiting && <TripOffer me={me} id={booking.id} />}
        {active && !choosing && (
          <SkyCard sky={sky} date={night.date}>
            {cancellation.answer === "bad_sky" ? (
              <button type="button" className="btn" onClick={() => open("reserva")}>
                Ver como cancelar
              </button>
            ) : (
              part !== "ceu" && (
                <button type="button" className="btn" onClick={() => open("ceu")}>
                  Ver previsão
                </button>
              )
            )}
            <WatchSky night={night} sky={sky} />
          </SkyCard>
        )}
        <Tabs label="Partes da viagem" options={parts} selected={part} onSelect={open} />
        <div className={`trip-part trip-part--${part}`}>
          {part === "roteiro" && tour && <Plan booking={booking} tour={tour} />}
          {part === "preparar" && <Prepare me={me} booking={booking} />}
          {part === "ceu" && tour && <TripSky place={tour.place} date={night.date} />}
          {part === "reserva" && (
            <Summary booking={booking} tour={tour} active={active} cancel={cancel} />
          )}
        </div>
      </div>
    </div>
  );
}

export default function Trip() {
  const { me } = useAccount();
  const [params] = useSearchParams();
  const id = params.get("reserva") ?? "";
  const { data: booking, error, isFetching, refetch } = useBookingQuery(me, id);
  if (me.role !== "customer") return <Navigate to={LINKS.account} replace />;
  if (booking) return <TripView key={booking.id} me={me} booking={booking} />;

  const missing = !id || (error instanceof ApiError && error.status === 404);
  return (
    <div className="screen screen--banner">
      <Photo src={photoUrl("ceu-parque")} alt="" className="screen__banner" />
      <div className="screen__side">
        {missing ? (
          <div className="screen__title">
            <h1>Viagem não encontrada</h1>
            <p>O endereço pode estar errado, ou a reserva é de outra conta.</p>
            <SiteLink to={LINKS.trips} className="btn btn--primary">
              Ver minhas viagens
            </SiteLink>
          </div>
        ) : error && !isFetching ? (
          <div className="card" role="alert">
            <LoadError
              message="Não conseguimos abrir a sua viagem agora."
              error={error}
              onRetry={() => refetch()}
            />
          </div>
        ) : (
          <p role="status">Abrindo a sua viagem…</p>
        )}
      </div>
    </div>
  );
}
