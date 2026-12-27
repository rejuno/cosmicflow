// AS RESERVAS EM LISTA. No celular, cada linha vira um cartão
import { situationOf } from "../../lib/desk";
import { formatHour, formatPrice, formatShortDate, plural } from "../../lib/format";
import type { DeskBooking } from "../../services/types";

const TONES = {
  good: "status status--confirmed",
  fair: "status",
  poor: "status status--cancelled",
};

export function Situation({ booking }: { booking: DeskBooking }) {
  const { status, attendance, payment, night } = booking;
  const { startsAt } = night;
  const { text, tone } = situationOf({ status, attendance, payment, startsAt }, new Date());
  return <span className={TONES[tone]}>{text}</span>;
}

type Props = {
  bookings: DeskBooking[];
  // Na ficha de um cliente, o nome dele não se repete em cada linha
  ofCustomer?: boolean;
  onOpen: (id: string) => void;
};

export default function BookingsTable({ bookings, ofCustomer, onOpen }: Props) {
  return (
    <table className="office-table">
      <caption className="sr-only">Reservas</caption>
      <thead>
        <tr>
          <th scope="col">Data</th>
          <th scope="col">{ofCustomer ? "Passeio" : "Cliente"}</th>
          <th scope="col">Grupo</th>
          <th scope="col">Valor</th>
          <th scope="col">Situação</th>
        </tr>
      </thead>
      <tbody>
        {bookings.map((booking) => {
          const { id, code, customer, night, people, totalCents } = booking;
          return (
            <tr key={id}>
              <td>
                <span className="two-lines">
                  <b>{formatShortDate(night.date)}</b>
                  <small>{formatHour(night.startsAt)}</small>
                </span>
              </td>
              <td>
                <span className="two-lines">
                  <button type="button" className="row-button" onClick={() => onOpen(id)}>
                    {ofCustomer ? night.tour.name : customer.name}
                    <span className="sr-only">, abrir a reserva {code}</span>
                  </button>
                  <small>{ofCustomer ? `Reserva ${code}` : night.tour.name}</small>
                </span>
              </td>
              <td>{plural(people, "pessoa", "pessoas")}</td>
              <td>{formatPrice(totalCents)}</td>
              <td>
                <Situation booking={booking} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
