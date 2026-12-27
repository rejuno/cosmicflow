// A FICHA DE UM CLIENTE: os números, os contatos e todas as reservas
import { useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { runsAgency } from "../../hooks/agenda";
import { useCustomerQuery } from "../../hooks/desk";
import { useAccount } from "../../hooks/useAccount";
import { phoneLink } from "../../lib/desk";
import {
  formatDatePart,
  formatPrice,
  formatShortDate,
  plural,
  toBrasiliaDate,
} from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import { ApiError } from "../../services/api";
import type { DeskCustomerDetail, Person } from "../../services/types";
import BookingDialog from "./BookingDialog";
import BookingsTable from "./BookingsTable";
import NewBooking from "./NewBooking";
import OfficePage from "./OfficePage";
import OfficeState from "./OfficeState";

export const meta = () =>
  agencyMeta({
    title: "Um cliente · Trilha Celeste",
    description: "Os contatos e as reservas de um cliente.",
    image: "ceu-parque",
  });

function CustomerView({ me, customer }: { me: Person; customer: DeskCustomerDetail }) {
  const [open, setOpen] = useState("");
  const [booking, setBooking] = useState(false);
  const [saved, setSaved] = useState("");
  const { id, name, email, phone, city, emergencyContact, nextTrip, lastTrip } = customer;
  const since = formatDatePart(toBrasiliaDate(customer.since), { month: "long", year: "numeric" });
  const numbers = [
    {
      label: "Passeios feitos",
      value: customer.trips,
      note: plural(customer.missed, "falta", "faltas"),
    },
    { label: "Já pagou", value: formatPrice(customer.paidCents), note: "Sempre no local" },
    {
      label: "Próximo passeio",
      value: nextTrip ? formatShortDate(nextTrip) : "Nenhum",
      note: lastTrip ? `Última visita: ${formatShortDate(lastTrip)}` : "Ainda não foi",
    },
  ];

  return (
    <OfficePage
      title={name}
      subtitle={`Cliente desde ${since}`}
      action={
        <button type="button" className="btn btn--primary" onClick={() => setBooking(true)}>
          Nova reserva
        </button>
      }
    >
      {booking && (
        <NewBooking
          me={me}
          customer={{ id, name }}
          onClose={() => setBooking(false)}
          onSaved={({ night }) => {
            setBooking(false);
            setSaved(`Reserva feita para ${formatShortDate(night.date)}.`);
          }}
        />
      )}
      {open && <BookingDialog key={open} me={me} id={open} onClose={() => setOpen("")} />}
      <div className="night-top">
        <SiteLink to={LINKS.customers} className="link">
          ← Clientes
        </SiteLink>
      </div>
      <p className="saved" role="status">
        {saved}
      </p>
      <dl className="numbers">
        {numbers.map(({ label, value, note }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
            <dd className="numbers__note">{note}</dd>
          </div>
        ))}
      </dl>
      <section className="card">
        <h2>Contatos</h2>
        <dl className="rows">
          <div>
            <dt>E-mail</dt>
            <dd>
              <a className="link" href={`mailto:${email}`}>
                {email}
              </a>
            </dd>
          </div>
          <div>
            <dt>WhatsApp</dt>
            <dd>
              {phone ? (
                <a className="link" href={phoneLink(phone)}>
                  {phone}
                </a>
              ) : (
                "Não informado"
              )}
            </dd>
          </div>
          {city && (
            <div>
              <dt>Cidade</dt>
              <dd>{city}</dd>
            </div>
          )}
          <div>
            <dt>Emergência</dt>
            <dd>
              {emergencyContact ? (
                <>
                  {emergencyContact.name},{" "}
                  <a className="link" href={phoneLink(emergencyContact.phone)}>
                    {emergencyContact.phone}
                  </a>
                </>
              ) : (
                "Não informado"
              )}
            </dd>
          </div>
        </dl>
      </section>
      {customer.bookings.length > 0 ? (
        <BookingsTable bookings={customer.bookings} ofCustomer onOpen={setOpen} />
      ) : (
        <div className="card">
          <h2>Nenhuma reserva ainda</h2>
          <p>Quando esta pessoa reservar, os passeios aparecem aqui.</p>
        </div>
      )}
    </OfficePage>
  );
}

function CustomerOf({ me }: { me: Person }) {
  const [params] = useSearchParams();
  const id = params.get("cliente") ?? "";
  const { data: customer, error, isError, isFetching, refetch } = useCustomerQuery(me, id);
  if (customer) return <CustomerView key={id} me={me} customer={customer} />;

  if (!id || (error instanceof ApiError && error.status === 404)) {
    return (
      <OfficePage
        title="Cliente não encontrado"
        subtitle="O endereço pode estar errado."
        action={
          <SiteLink to={LINKS.customers} className="btn btn--primary">
            Ver os clientes
          </SiteLink>
        }
      />
    );
  }
  return (
    <OfficePage title="Cliente" subtitle="Os contatos e as reservas.">
      <OfficeState failed={isError && !isFetching} error={error} onRetry={refetch} />
    </OfficePage>
  );
}

export default function Customer() {
  const { me } = useAccount();
  if (!runsAgency(me)) return <Navigate to={LINKS.account} replace />;
  return <CustomerOf me={me} />;
}
