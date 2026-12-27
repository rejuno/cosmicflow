/*
 * O GRUPO E A CHEGADA. A marca aparece na hora e é guardada no celular: o envio pode esperar o sinal.
 * Receber não funciona sem sinal: dinheiro só conta como recebido quando o servidor confirma.
 */
import { useState } from "react";
import { useArrivals } from "../../hooks/arrivals";
import { METHODS, phoneLink } from "../../lib/desk";
import { formatPrice, plural } from "../../lib/format";
import type { Attendance, NightDetail, Person } from "../../services/types";
import Receive from "./Receive";

export type Guest = NightDetail["bookings"][number];
type Props = { me: Person; night: NightDetail; onMessage: () => void };

function guestState({ status, attendance, payment }: Guest, waiting: boolean): string {
  if (status === "awaiting_customer") return "Veio de outra noite e ainda não confirmou";
  if (payment) return `Chegou, pago em ${METHODS[payment.method]}`;
  if (waiting) return `${attendance === "came" ? "Chegou" : "Faltou"}, guardado no celular`;
  if (attendance === "missed") return "Faltou";
  return attendance === "came" ? "Chegou, falta pagar" : "Ainda não chegou";
}

type CardProps = {
  guest: Guest;
  open: boolean; // já é o dia do passeio
  waiting: boolean;
  refused?: string;
  onMark: (attendance: Attendance) => void;
  onReceive: () => void;
};

function GuestCard({ guest, open, waiting, refused, onMark, onReceive }: CardProps) {
  const { customer, people, travelers, guideNote, emergencyContact, attendance, payment } = guest;
  const canMark = open && guest.status === "confirmed";
  return (
    <li className={`guest${attendance ? ` guest--${attendance}` : ""}`}>
      <div className="guest__head">
        <h3>{customer.name}</h3>
        <span>{plural(people, "pessoa", "pessoas")}</span>
      </div>
      <p className="guest__state">{guestState(guest, waiting)}</p>
      {travelers.length > 0 && <p className="guest__names">{travelers.join(", ")}</p>}
      {guideNote && (
        <p className="guest__note">
          <b>Recado:</b> {guideNote}
        </p>
      )}
      {canMark && !payment && (
        <div className="guest__marks" role="group" aria-label={`Chegada de ${customer.name}`}>
          <button
            type="button"
            className="big-button big-button--came"
            aria-pressed={attendance === "came"}
            onClick={() => onMark("came")}
          >
            Chegou
          </button>
          <button
            type="button"
            className="big-button"
            aria-pressed={attendance === "missed"}
            onClick={() => onMark("missed")}
          >
            Faltou
          </button>
        </div>
      )}
      {refused && (
        <p className="form__error" role="alert">
          A marca não foi aceita. {refused}
        </p>
      )}
      <div className="guest__actions">
        {canMark && !payment && attendance !== "missed" && (
          <button type="button" className="btn" onClick={onReceive}>
            Receber {formatPrice(guest.totalCents)}
          </button>
        )}
        {customer.phone && (
          <a
            className="btn"
            href={phoneLink(customer.phone)}
            aria-label={`Ligar para ${customer.name}`}
          >
            Ligar
          </a>
        )}
        {emergencyContact && (
          <a className="link" href={phoneLink(emergencyContact.phone)}>
            Emergência: {emergencyContact.name}
          </a>
        )}
      </div>
    </li>
  );
}

const sumPeople = (list: Guest[]) => list.reduce((sum, { people }) => sum + people, 0);

export default function Group({ me, night, onMessage }: Props) {
  const { queue, refused, mark } = useArrivals(me);
  const [receiving, setReceiving] = useState("");
  // O que foi marcado aqui vale na tela, mesmo antes de chegar ao servidor
  const guests = night.bookings.map((guest) => {
    const arrival = queue.find(({ bookingId }) => bookingId === guest.id);
    return arrival && !guest.payment ? { ...guest, attendance: arrival.attendance } : guest;
  });
  const total = sumPeople(guests);
  const came = sumPeople(guests.filter(({ attendance }) => attendance === "came"));
  const paid = guests.filter(({ payment }) => payment).length;
  const paying = guests.find(({ id }) => id === receiving);

  if (guests.length === 0) {
    return (
      <p className="card empty">
        Ninguém reservou ainda. As reservas do site aparecem aqui na hora.
      </p>
    );
  }
  return (
    <section className="group" aria-labelledby="group-title">
      <div className="card group__board">
        <div>
          <h2 id="group-title" aria-live="polite">
            {night.checkInOpen
              ? `${came} de ${total} ${total === 1 ? "chegou" : "chegaram"}`
              : plural(total, "pessoa no grupo", "pessoas no grupo")}
          </h2>
          <p>
            {night.checkInOpen
              ? `${paid} de ${plural(guests.length, "reserva paga", "reservas pagas")}`
              : "A chegada abre no dia do passeio."}
          </p>
        </div>
        {night.editable && (
          <button type="button" className="btn btn--primary" onClick={onMessage}>
            Recado ao grupo
          </button>
        )}
      </div>
      {paying && (
        <Receive me={me} nightId={night.id} guest={paying} onClose={() => setReceiving("")} />
      )}
      <ul className="group__list">
        {guests.map((guest) => (
          <GuestCard
            key={guest.id}
            guest={guest}
            open={night.checkInOpen}
            waiting={queue.some(({ bookingId }) => bookingId === guest.id)}
            refused={refused[guest.id]}
            onMark={(attendance) => {
              if (guest.attendance !== attendance) mark(guest.id, attendance);
            }}
            onReceive={() => setReceiving(guest.id)}
          />
        ))}
      </ul>
    </section>
  );
}
