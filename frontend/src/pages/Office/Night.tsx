/*
 * A PÁGINA DE UMA NOITE: quem vai, os contatos, o céu e o que a dona pode mudar.
 * O endereço tem o id. A noite de outra cópia, para o servidor, não existe.
 */
import { useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import Face from "../../components/agency/Face";
import Score from "../../components/agency/Score";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { TOURS } from "../../content/tours";
import { useAgendaNightQuery, worksHere } from "../../hooks/agenda";
import { useAccount } from "../../hooks/useAccount";
import { phoneLink } from "../../lib/desk";
import { capitalize, formatHour, formatLongDate, formatPrice, plural } from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import { REASONS } from "../../lib/reschedule";
import { ApiError } from "../../services/api";
import type { NightCancelled, NightDetail, Person } from "../../services/types";
import TripSky from "../Account/TripSky";
import FieldWork from "../Guide/FieldWork";
import GuideNight from "../Guide/GuideNight";
import CancelNight from "./CancelNight";
import CheckInPanel from "./CheckInPanel";
import EditNight from "./EditNight";
import NewBooking from "./NewBooking";
import OfficePage from "./OfficePage";
import OfficeState from "./OfficeState";
import PrintList from "./PrintList";
import Seats from "./Seats";

export const meta = () =>
  agencyMeta({
    title: "Uma noite · Trilha Celeste",
    description: "Quem vai, os contatos e a previsão do céu de uma noite.",
    image: "ceu-parque",
  });

const Phone = ({ number }: { number: string }) => (
  <a className="link" href={phoneLink(number)}>
    {number}
  </a>
);

function Bookings({ me, night }: { me: Person; night: NightDetail }) {
  const { bookings } = night;
  return (
    <section className="card">
      <h2>Quem vai</h2>
      {night.status === "cancelled" && (
        <p className="empty">
          Esta noite foi cancelada.{night.cancelReason && ` ${REASONS[night.cancelReason]}.`}{" "}
          <SiteLink to={LINKS.bookingsWaiting} className="link">
            Ver quem ainda não respondeu
          </SiteLink>
        </p>
      )}
      {bookings.length === 0 && night.status === "open" && (
        <p className="empty">Ninguém reservou ainda. As reservas do site aparecem aqui na hora.</p>
      )}
      <ul className="guests">
        {bookings.map((booking) => {
          const { id, people, totalCents, customer, travelers, emergencyContact, guideNote } =
            booking;
          return (
            <li key={id}>
              <div className="guests__head">
                <h3>
                  <SiteLink to={LINKS.customer(customer.id)}>{customer.name}</SiteLink>
                </h3>
                <span>
                  {plural(people, "pessoa", "pessoas")}, {formatPrice(totalCents)}
                </span>
              </div>
              {booking.status === "awaiting_customer" && (
                <p className="guests__waiting">Veio de outra noite e ainda não confirmou.</p>
              )}
              <dl className="rows">
                <div>
                  <dt>Telefone</dt>
                  <dd>{customer.phone ? <Phone number={customer.phone} /> : "Não informado"}</dd>
                </div>
                <div>
                  <dt>Nomes</dt>
                  <dd>{travelers.length > 0 ? travelers.join(", ") : "Ainda não informados"}</dd>
                </div>
                <div>
                  <dt>Contato de emergência</dt>
                  <dd>
                    {emergencyContact ? (
                      <>
                        {emergencyContact.name}, <Phone number={emergencyContact.phone} />
                      </>
                    ) : (
                      "Não informado"
                    )}
                  </dd>
                </div>
                {guideNote && (
                  <div>
                    <dt>Recado</dt>
                    <dd>{guideNote}</dd>
                  </div>
                )}
              </dl>
              {night.checkInOpen && booking.status === "confirmed" && (
                <CheckInPanel me={me} booking={booking} />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Summary({ night }: { night: NightDetail }) {
  const tour = TOURS.find(({ slug }) => slug === night.tour.slug);
  return (
    <section className="card">
      <div className="card__head">
        <h2>Resumo</h2>
        {night.sky && <Score sky={night.sky} />}
      </div>
      <dl className="rows">
        <div>
          <dt>Guia</dt>
          <dd className="night-guide">
            <Face name={night.guide.name} />
            {night.guide.name}
          </dd>
        </div>
        <div>
          <dt>Vagas</dt>
          <dd>
            <Seats taken={night.takenSeats} total={night.seats} />
          </dd>
        </div>
        {tour && (
          <div>
            <dt>Encontro</dt>
            <dd>{tour.meeting.place}</dd>
          </div>
        )}
        {tour && (
          <div>
            <dt>Duração</dt>
            <dd>{tour.duration}</dd>
          </div>
        )}
        <div>
          <dt>{night.checkInOpen ? "Falta receber" : "A receber no dia"}</dt>
          <dd>{formatPrice(night.toReceiveCents)}</dd>
        </div>
        {night.receivedCents > 0 && (
          <div>
            <dt>Já recebido</dt>
            <dd>{formatPrice(night.receivedCents)}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}

function savedText(notified: number) {
  if (notified === 0) return "Noite atualizada.";
  return `Noite atualizada. ${plural(notified, "cliente vai", "clientes vão")} receber o novo horário.`;
}

function cancelledText({ notified, movedTo, emailed }: NightCancelled, demo: boolean) {
  if (notified === 0) return "Noite cancelada. Ninguém tinha reservado.";
  const who = plural(notified, "cliente precisa", "clientes precisam");
  const what = movedTo ? "confirmar a nova data" : "escolher outra data";
  const how = demo
    ? "Na demonstração, o aviso aparece em Mensagens, na conta do cliente."
    : emailed
      ? "O aviso já está a caminho do e-mail deles."
      : "O site não está enviando e-mails: avise cada um pelo WhatsApp.";
  return `Noite cancelada. ${who} ${what}. ${how}`;
}

function NightView({ me, night }: { me: Person; night: NightDetail }) {
  const [editing, setEditing] = useState(false);
  const [booking, setBooking] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [saved, setSaved] = useState("");
  const tour = TOURS.find(({ slug }) => slug === night.tour.slug);
  const when = `${capitalize(formatLongDate(night.date))}, às ${formatHour(night.startsAt)}`;

  return (
    <OfficePage
      title={night.tour.name}
      subtitle={`${when}. ${night.place.name}`}
      action={
        night.editable && (
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              setSaved("");
              setEditing(true);
            }}
          >
            Editar noite
          </button>
        )
      }
    >
      {editing && (
        <EditNight
          me={me}
          night={night}
          onClose={() => setEditing(false)}
          onSaved={(notified) => {
            setEditing(false);
            setSaved(savedText(notified));
          }}
        />
      )}
      {booking && (
        <NewBooking
          me={me}
          nightId={night.id}
          onClose={() => setBooking(false)}
          onSaved={({ customer }) => {
            setBooking(false);
            setSaved(`Reserva feita para ${customer.name}.`);
          }}
        />
      )}
      {cancelling && (
        <CancelNight
          me={me}
          night={night}
          onClose={() => setCancelling(false)}
          onDone={(result) => {
            setCancelling(false);
            setSaved(cancelledText(result, me.demoUntil !== null));
          }}
        />
      )}
      <PrintList night={night} />
      <div className="night-top">
        <SiteLink to={`${LINKS.agenda}?mes=${night.date.slice(0, 7)}`} className="link">
          ← Agenda
        </SiteLink>
        {night.status === "cancelled" ? (
          <span className="status status--cancelled">Cancelada</span>
        ) : (
          !night.editable && <span className="score__none">Já começou ou já aconteceu</span>
        )}
        <div className="night-top__actions">
          {night.editable && night.takenSeats < night.seats && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                setSaved("");
                setBooking(true);
              }}
            >
              Nova reserva
            </button>
          )}
          {night.bookings.length > 0 && (
            <button type="button" className="btn" onClick={() => window.print()}>
              Imprimir lista
            </button>
          )}
          {night.editable && (
            <button
              type="button"
              className="btn btn--danger"
              onClick={() => {
                setSaved("");
                setCancelling(true);
              }}
            >
              Cancelar noite
            </button>
          )}
        </div>
      </div>
      <p className="saved" role="status">
        {saved}
      </p>
      <div className="office-pair">
        <Bookings me={me} night={night} />
        <div className="office-stack">
          <Summary night={night} />
          <FieldWork me={me} night={night} onChooseGuide={() => setEditing(true)} />
          {tour && night.sky?.status === "available" && (
            <div className="card">
              <TripSky place={tour.place} date={night.date} />
            </div>
          )}
        </div>
      </div>
    </OfficePage>
  );
}

function NightOf({ me }: { me: Person }) {
  const [params] = useSearchParams();
  const id = params.get("noite") ?? "";
  const { data: night, error, isError, isFetching, refetch } = useAgendaNightQuery(me, id);
  if (night) {
    const View = me.role === "guide" ? GuideNight : NightView;
    return <View key={night.id} me={me} night={night} />;
  }

  const guide = me.role === "guide";
  const status = error instanceof ApiError ? error.status : 0;
  if (!id || status === 404 || status === 403) {
    return (
      <OfficePage
        title={status === 403 ? "Esta noite não é sua" : "Noite não encontrada"}
        subtitle={
          status === 403 ? "Outra pessoa vai guiar esta noite." : "O endereço pode estar errado."
        }
        action={
          <SiteLink to={guide ? LINKS.account : LINKS.agenda} className="btn btn--primary">
            {guide ? "Ver as suas noites" : "Ir para a agenda"}
          </SiteLink>
        }
      />
    );
  }
  return (
    <OfficePage title="Noite" subtitle="Quem vai, os contatos e o céu.">
      <OfficeState failed={isError && !isFetching} error={error} onRetry={refetch} />
    </OfficePage>
  );
}

export default function Night() {
  const { me } = useAccount();
  if (!worksHere(me)) return <Navigate to={LINKS.account} replace />;
  return <NightOf me={me} />;
}
