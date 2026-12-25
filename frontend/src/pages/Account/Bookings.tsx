// AS RESERVAS DO CLIENTE em Minha conta: as próximas e as anteriores
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { useBookingsQuery } from "../../hooks/bookings";
import { splitBookings, STATUS_NAMES } from "../../lib/bookings";
import { formatDatePart, formatHour, formatPrice, plural, todayInBrasilia } from "../../lib/format";
import type { Booking, Person } from "../../services/types";

function BookingRow({ booking }: { booking: Booking }) {
  const { id, night, people, status, totalCents } = booking;
  return (
    <li>
      <p className="my-bookings__day">
        <b>{Number(night.date.slice(8))}</b>
        <span>{formatDatePart(night.date, { month: "short" })}</span>
      </p>
      <div>
        <h3>
          <SiteLink to={LINKS.receipt(id)}>{night.tour.name}</SiteLink>
        </h3>
        <p>
          {formatHour(night.startsAt)}, {plural(people, "pessoa", "pessoas")},{" "}
          {formatPrice(totalCents)}
        </p>
      </div>
      <p className={`my-bookings__status my-bookings__status--${status}`}>{STATUS_NAMES[status]}</p>
    </li>
  );
}

export default function Bookings({ me }: { me: Person }) {
  const { data, isError, isFetching, refetch } = useBookingsQuery(me);

  if (!data) {
    return isError && !isFetching ? (
      <div role="alert">
        <p>Não conseguimos buscar as suas reservas agora.</p>
        <button type="button" className="btn" onClick={() => refetch()}>
          Tentar de novo
        </button>
      </div>
    ) : (
      <p role="status">Buscando as suas reservas…</p>
    );
  }
  if (data.length === 0) return <p>Você ainda não tem reservas. Que tal escolher uma noite?</p>;

  const { next, previous } = splitBookings(data, todayInBrasilia());
  return (
    <div className="my-bookings">
      {next.length > 0 && (
        <section aria-labelledby="next-title">
          <h2 id="next-title">Próximas noites</h2>
          <ul>
            {next.map((booking) => (
              <BookingRow key={booking.id} booking={booking} />
            ))}
          </ul>
        </section>
      )}
      {previous.length > 0 && (
        <section aria-labelledby="previous-title">
          <h2 id="previous-title">Anteriores</h2>
          <ul>
            {previous.map((booking) => (
              <BookingRow key={booking.id} booking={booking} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
