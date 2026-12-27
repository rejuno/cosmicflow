// UMA RESERVA, aberta por cima da lista: quem vai, o pagamento e o que a dona pode fazer
import { useState } from "react";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { useCheckIn, useDeskBookingQuery } from "../../hooks/desk";
import { METHODS, phoneLink } from "../../lib/desk";
import {
  capitalize,
  formatHour,
  formatLongDate,
  formatMoment,
  formatPrice,
  formatShortDate,
  plural,
} from "../../lib/format";
import { ApiError } from "../../services/api";
import type { DeskBookingDetail, Person } from "../../services/types";
import { Situation } from "./BookingsTable";
import CheckInPanel from "./CheckInPanel";
import OfficeDialog from "./OfficeDialog";
import OfficeState from "./OfficeState";

const REASONS = {
  customer: "O cliente cancelou pelo site",
  sky: "Cancelada por causa da previsão do céu",
  agency: "A agência cancelou a pedido do cliente",
};

function Details({ booking }: { booking: DeskBookingDetail }) {
  const { customer, night, people, travelers, emergencyContact, guideNote } = booking;
  const { cancelledAt, cancelReason, undonePayments } = booking;
  return (
    <>
      <dl className="rows">
        <div>
          <dt>Quando</dt>
          <dd>
            {capitalize(formatLongDate(night.date))}, às {formatHour(night.startsAt)}
          </dd>
        </div>
        <div>
          <dt>Passeio</dt>
          <dd>
            <SiteLink to={LINKS.night(night.id)} className="link">
              {night.tour.name}
            </SiteLink>
          </dd>
        </div>
        <div>
          <dt>Valor</dt>
          <dd>
            {plural(people, "pessoa", "pessoas")}, {formatPrice(booking.totalCents)}
          </dd>
        </div>
        <div>
          <dt>WhatsApp</dt>
          <dd>
            {customer.phone ? (
              <a className="link" href={phoneLink(customer.phone)}>
                {customer.phone}
              </a>
            ) : (
              "Não informado"
            )}
          </dd>
        </div>
        <div>
          <dt>Quem vai</dt>
          <dd>{travelers.length > 0 ? travelers.join(", ") : "Ainda não informado"}</dd>
        </div>
        {emergencyContact && (
          <div>
            <dt>Emergência</dt>
            <dd>
              {emergencyContact.name},{" "}
              <a className="link" href={phoneLink(emergencyContact.phone)}>
                {emergencyContact.phone}
              </a>
            </dd>
          </div>
        )}
        {guideNote && (
          <div>
            <dt>Recado</dt>
            <dd>{guideNote}</dd>
          </div>
        )}
      </dl>
      {cancelledAt && (
        <p className="office-dialog__note">
          {cancelReason ? REASONS[cancelReason] : "Cancelada"}, em {formatMoment(cancelledAt)}.
        </p>
      )}
      {undonePayments.length > 0 && (
        <section className="skipped">
          <h3>{plural(undonePayments.length, "pagamento desfeito", "pagamentos desfeitos")}</h3>
          <ul>
            {undonePayments.map(({ date, amountCents, method, undoneAt, undoneBy }) => (
              <li key={date}>
                {formatPrice(amountCents)}, {METHODS[method]}. Desfeito por {undoneBy} em{" "}
                {formatMoment(undoneAt)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

type Props = { me: Person; id: string; onClose: () => void };

export default function BookingDialog({ me, id, onClose }: Props) {
  const { data: booking, error, isError, isFetching, refetch } = useDeskBookingQuery(me, id);
  const cancel = useCheckIn(me, id);
  const link = useCheckIn(me, id);
  const [asking, setAsking] = useState(false);

  if (!booking) {
    const missing = error instanceof ApiError && error.status === 404;
    return (
      <OfficeDialog title={missing ? "Reserva não encontrada" : "Reserva"} onClose={onClose}>
        {missing ? (
          <p>O endereço pode estar errado.</p>
        ) : (
          <OfficeState failed={isError && !isFetching} error={error} onRetry={refetch} />
        )}
        <div className="form__buttons">
          <button type="button" className="btn" onClick={onClose}>
            Fechar
          </button>
        </div>
      </OfficeDialog>
    );
  }

  const { customer, night } = booking;
  if (asking) {
    return (
      <OfficeDialog title="Cancelar esta reserva?" onClose={() => setAsking(false)}>
        <p>
          {customer.name} recebe um aviso, e{" "}
          {booking.people === 1 ? "a vaga volta" : `as ${booking.people} vagas voltam`} para a
          agenda. Não dá para desfazer: seria preciso reservar de novo.
        </p>
        {cancel.error && (
          <p className="form__error" role="alert">
            {cancel.error.message}
          </p>
        )}
        <div className="form__buttons">
          <button type="button" className="btn" onClick={() => setAsking(false)}>
            Manter a reserva
          </button>
          <button
            type="button"
            className="btn btn--danger"
            disabled={cancel.isPending}
            onClick={() => cancel.mutate({ kind: "cancel" }, { onSuccess: () => setAsking(false) })}
          >
            {cancel.isPending ? "Cancelando…" : "Cancelar a reserva"}
          </button>
        </div>
      </OfficeDialog>
    );
  }

  return (
    <OfficeDialog title={customer.name} onClose={onClose}>
      <div className="booking-head">
        <span>Reserva {booking.code}</span>
        <Situation booking={booking} />
      </div>
      <Details booking={booking} />
      {booking.reschedule && (
        <p className="office-dialog__note">
          A noite de {formatShortDate(booking.reschedule.from)} foi cancelada.{" "}
          {booking.reschedule.expired
            ? "O cliente não respondeu no prazo. Se ele ainda quiser ir, envie outro link."
            : `O cliente pode responder até ${formatMoment(booking.reschedule.answerBy)}.`}
        </p>
      )}
      {link.error && (
        <p className="form__error" role="alert">
          {link.error.message}
        </p>
      )}
      {booking.checkInOpen && <CheckInPanel me={me} booking={booking} />}
      {booking.status === "confirmed" && !booking.checkInOpen && (
        <p className="office-dialog__note">
          Pagamento e presença abrem no dia do passeio, {night.date.split("-").reverse().join("/")}.
        </p>
      )}
      <div className="form__buttons">
        <button type="button" className="btn" onClick={onClose}>
          Fechar
        </button>
        {booking.reschedule?.expired && (
          <button
            type="button"
            className="btn btn--primary"
            disabled={link.isPending}
            onClick={() => link.mutate({ kind: "link" })}
          >
            {link.isPending ? "Enviando…" : "Enviar outro link"}
          </button>
        )}
        {booking.cancellable && (
          <button type="button" className="btn btn--danger" onClick={() => setAsking(true)}>
            Cancelar reserva
          </button>
        )}
        <SiteLink to={LINKS.customer(customer.id)} className="btn">
          Ver cliente
        </SiteLink>
      </div>
    </OfficeDialog>
  );
}
