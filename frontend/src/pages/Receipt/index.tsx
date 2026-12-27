/*
 * O COMPROVANTE de uma reserva. O endereço só tem o id: quem abre precisa ter entrado,
 * e o servidor só mostra a reserva da própria pessoa.
 */
import LoadError from "../../components/agency/LoadError";
import { Navigate, useLocation } from "react-router";
import Footer from "../../components/agency/Footer";
import SiteLink from "../../components/agency/SiteLink";
import TripFacts from "../../components/agency/TripFacts";
import { LINKS } from "../../content/links";
import { TOURS } from "../../content/tours";
import { useBookingQuery, useBookingsQuery } from "../../hooks/bookings";
import { useMe } from "../../hooks/session";
import { useUrlParams } from "../../hooks/useUrlParams";
import { bookingCode, waitsAnswer } from "../../lib/bookings";
import { agencyMeta } from "../../lib/meta";
import { ApiError } from "../../services/api";
import type { Booking } from "../../services/types";
import "../../styles/trip.css";

export const meta = () =>
  agencyMeta({
    title: "Comprovante da reserva · Trilha Celeste",
    description: "Os dados da sua noite na Chapada dos Veadeiros.",
    image: "via-lactea",
  });

function Ticket({ booking, isNew }: { booking: Booking; isNew: boolean }) {
  const { night, people, unitPriceCents } = booking;
  const cancelled = booking.status === "cancelled";
  const waiting = waitsAnswer(booking); // a agência mudou a noite: o comprovante ainda não vale
  const content = TOURS.find(({ slug }) => slug === night.tour.slug);

  return (
    <>
      <div role={isNew ? "status" : undefined}>
        <h1 className="section-title">
          {cancelled ? (
            "Reserva cancelada"
          ) : waiting ? (
            "Falta a sua resposta"
          ) : isNew ? (
            <>
              Sua noite está <em>reservada</em>
            </>
          ) : (
            "Comprovante"
          )}
        </h1>
        {waiting && <p>A agência mudou a data deste passeio. Responda na página da viagem.</p>}
        {!cancelled && !waiting && (
          <p>Mostre o código ao guia no dia. O pagamento é na hora, no local.</p>
        )}
      </div>
      <div className="trip-grid">
        <article className="trip-card trip-card--ticket">
          <p className="trip-code">
            <span>Código da reserva</span>
            <b>{bookingCode(booking.id)}</b>
          </p>
          <div>
            <h2>{night.tour.name}</h2>
            <TripFacts
              slug={night.tour.slug}
              date={night.date}
              startsAt={night.startsAt}
              guide={night.guide.name}
              people={people}
              unitPriceCents={unitPriceCents}
            />
          </div>
        </article>
        <div className="trip-action">
          {content && !cancelled && (
            <>
              <h2>Para a noite dar certo</h2>
              <h3>Como chegar</h3>
              <p>{content.meeting.text}</p>
              <h3>O que levar</h3>
              <p>{content.bring}</p>
            </>
          )}
          <div className="actions">
            <SiteLink to={LINKS.trip(booking.id)} className="btn btn--primary">
              Ver a viagem
            </SiteLink>
            <SiteLink to={LINKS.messages} className="btn">
              Ver mensagens
            </SiteLink>
            <SiteLink to={LINKS.tours} className="btn">
              Ver outros passeios
            </SiteLink>
          </div>
        </div>
      </div>
    </>
  );
}

export default function Receipt() {
  const id = useUrlParams()?.get("reserva");
  const { state } = useLocation();
  const { data: me } = useMe({ always: true });
  const { data: bookings } = useBookingsQuery(me);
  const { data: detail, error, isFetching, refetch } = useBookingQuery(me, id ?? "");
  // Quem acabou de reservar já tem a reserva na lista
  const booking = detail ?? bookings?.find((item) => item.id === id);
  if (me === null) return <Navigate to={LINKS.signIn} replace />;

  const missing = id === "" || (error instanceof ApiError && error.status === 404);
  let content;
  if (booking) {
    content = <Ticket booking={booking} isNew={Boolean((state as { isNew?: boolean })?.isNew)} />;
  } else if (missing) {
    content = (
      <>
        <h1 className="section-title">Reserva não encontrada</h1>
        <p>O endereço pode estar errado, ou a reserva é de outra conta.</p>
        <SiteLink to={LINKS.trips} className="btn btn--primary">
          Ver minhas reservas
        </SiteLink>
      </>
    );
  } else if (error && !isFetching) {
    content = (
      <div role="alert">
        <LoadError
          message="Não conseguimos abrir o comprovante agora."
          error={error}
          onRetry={() => refetch()}
        />
      </div>
    );
  } else {
    content = <p role="status">Abrindo o comprovante…</p>;
  }

  return (
    <>
      <section className="trip wrap">{content}</section>
      <Footer />
    </>
  );
}
