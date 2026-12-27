/*
 * CANCELAR A RESERVA. A tela só mostra a resposta do servidor: o prazo e a nota do céu são
 * conferidos lá, de novo, quando a pessoa confirma.
 */
import { useState } from "react";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import type { useCancelBooking } from "../../hooks/bookings";
import { waitsAnswer } from "../../lib/bookings";
import { formatHour, formatLongDate, toBrasiliaDate } from "../../lib/format";
import type { BookingDetail } from "../../services/types";

type Props = { booking: BookingDetail; cancel: ReturnType<typeof useCancelBooking> };

export default function CancelTrip({ booking, cancel }: Props) {
  const [asking, setAsking] = useState(false);
  const { allowed, answer, freeUntil } = booking.cancellation;

  function explanation() {
    switch (answer) {
      case "in_time":
        if (waitsAnswer(booking)) {
          return <p>A agência mudou a data. Se não der para você, cancele sem custo.</p>;
        }
        return (
          <p>
            Grátis até{" "}
            <b>
              {formatLongDate(toBrasiliaDate(freeUntil))}, às {formatHour(freeUntil)}
            </b>
            .
          </p>
        );
      case "bad_sky":
        return (
          <p>
            O prazo normal acabou, mas a previsão é de céu fechado. Você ainda pode cancelar sem
            custo até a hora do passeio.
          </p>
        );
      case "sky_unknown":
        return (
          <p>
            Faltam menos de 48 horas, e a previsão do céu está fora do ar. Volte daqui a pouco para
            ver se dá para cancelar por aqui, ou fale com a agência.
          </p>
        );
      default:
        return (
          <p>
            Faltam menos de 48 horas para o passeio. Para mudar ou cancelar agora, fale com a
            agência.
          </p>
        );
    }
  }

  return (
    <section className="panel" aria-labelledby="cancel-title">
      <h2 id="cancel-title">Cancelamento</h2>
      {explanation()}
      {cancel.error && (
        <p className="form__error" role="alert">
          {cancel.error.message}
        </p>
      )}
      {!allowed ? (
        <SiteLink to={LINKS.contact} className="btn">
          Falar com a agência
        </SiteLink>
      ) : asking ? (
        <>
          <p>
            <b>Cancelar esta viagem?</b> Sua vaga volta para a agenda, e nada é cobrado.
          </p>
          <div className="actions">
            <button
              type="button"
              className="btn btn--danger"
              disabled={cancel.isPending}
              onClick={() => cancel.mutate(booking.id)}
            >
              {cancel.isPending ? "Cancelando…" : "Sim, cancelar"}
            </button>
            {/* O foco vai para a saída segura: um Enter sem querer não cancela nada */}
            <button
              type="button"
              className="btn"
              ref={(button) => button?.focus()}
              disabled={cancel.isPending}
              onClick={() => setAsking(false)}
            >
              Manter viagem
            </button>
          </div>
        </>
      ) : (
        <button type="button" className="btn" onClick={() => setAsking(true)}>
          Cancelar reserva
        </button>
      )}
    </section>
  );
}
