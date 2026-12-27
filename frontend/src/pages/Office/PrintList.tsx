// A LISTA DA NOITE NO PAPEL. Na tela, não aparece: quem mostra é o @media print de office.css
import { METHODS } from "../../lib/desk";
import { formatHour, formatLongDate, formatPrice, plural } from "../../lib/format";
import type { NightDetail } from "../../services/types";

function toPay({ payment, attendance, totalCents }: NightDetail["bookings"][number]) {
  if (payment) return `Pago, ${METHODS[payment.method]}`;
  return attendance === "missed" ? "Faltou" : formatPrice(totalCents);
}

export default function PrintList({ night }: { night: NightDetail }) {
  return (
    <section className="print-list">
      <p className="print-list__title">{night.tour.name}</p>
      <p>
        {formatLongDate(night.date)}, às {formatHour(night.startsAt)}. {night.place.name}. Guia:{" "}
        {night.guide.name}. {plural(night.takenSeats, "pessoa", "pessoas")}.
      </p>
      <table>
        <thead>
          <tr>
            <th>Veio</th>
            <th>Cliente</th>
            <th>Quem vai</th>
            <th>Emergência</th>
            <th>Recado</th>
            <th>A pagar</th>
          </tr>
        </thead>
        <tbody>
          {night.bookings.map((booking) => (
            <tr key={booking.id}>
              <td>{booking.attendance === "came" ? "Sim" : "☐"}</td>
              <td>
                {booking.customer.name}
                <br />
                {booking.customer.phone}
              </td>
              <td>
                {plural(booking.people, "pessoa", "pessoas")}
                {booking.travelers.length > 0 && `: ${booking.travelers.join(", ")}`}
              </td>
              <td>
                {booking.emergencyContact &&
                  `${booking.emergencyContact.name}, ${booking.emergencyContact.phone}`}
              </td>
              <td>{booking.guideNote}</td>
              <td>{toPay(booking)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>Esta folha tem dados pessoais. Destrua depois do passeio.</p>
    </section>
  );
}
