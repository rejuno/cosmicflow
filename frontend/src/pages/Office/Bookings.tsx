/*
 * TODAS AS RESERVAS. A busca, os filtros e as páginas acontecem no servidor, e ficam no endereço:
 * dá para voltar, recarregar e guardar o link. A reserva aberta também.
 */
import { useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import SelectField from "../../components/agency/SelectField";
import { LINKS } from "../../content/links";
import { TOURS } from "../../content/tours";
import { runsAgency } from "../../hooks/agenda";
import { useDeskBookingsQuery } from "../../hooks/desk";
import { useAccount } from "../../hooks/useAccount";
import { choosePage } from "../../lib/desk";
import { formatShortDate, plural } from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import { bookingsSheet } from "../../services/desk";
import type { BookingsFilter, DeskBookingDetail, Person } from "../../services/types";
import BookingDialog from "./BookingDialog";
import BookingsTable from "./BookingsTable";
import NewBooking from "./NewBooking";
import OfficePage from "./OfficePage";
import OfficeState from "./OfficeState";
import Pages from "./Pages";
import SearchField from "./SearchField";

export const meta = () =>
  agencyMeta({
    title: "Reservas · Trilha Celeste",
    description: "Todas as reservas da agência, com pagamento e presença.",
    image: "ceu-parque",
  });

type Option<T> = { value: T; address: string; label: string };
const PERIODS: Option<BookingsFilter["period"]>[] = [
  { value: "next", address: "", label: "Próximas" },
  { value: "past", address: "passadas", label: "Passadas" },
  { value: "all", address: "todas", label: "Todas as datas" },
];
const SITUATIONS: Option<BookingsFilter["situation"]>[] = [
  { value: "all", address: "", label: "Todas" },
  { value: "confirmed", address: "confirmadas", label: "Confirmadas" },
  { value: "to_check", address: "conferir", label: "A conferir" },
  { value: "waiting", address: "esperando", label: "Esperando o cliente" },
  { value: "cancelled", address: "canceladas", label: "Canceladas" },
];
// Um valor que não existe vale como o primeiro
const choose = <T,>(options: Option<T>[], address: string | null) =>
  options.find((option) => option.address === (address ?? "")) ?? options[0]!;

const savedText = ({ customer, night, people }: DeskBookingDetail) =>
  `Reserva feita para ${customer.name}: ${formatShortDate(night.date)}, ${plural(people, "pessoa", "pessoas")}.`;

function BookingsOf({ me }: { me: Person }) {
  const [params, setParams] = useSearchParams();
  const [booking, setBooking] = useState(false);
  const [saved, setSaved] = useState("");
  const period = choose(PERIODS, params.get("periodo"));
  const situation = choose(SITUATIONS, params.get("situacao"));
  const filter: BookingsFilter = {
    search: (params.get("busca") ?? "").slice(0, 80),
    period: period.value,
    situation: situation.value,
    tour: TOURS.find(({ slug }) => slug === params.get("passeio"))?.slug ?? "",
  };
  const page = choosePage(params.get("pagina"));
  const open = params.get("reserva");
  const { data, error, isError, isFetching, refetch } = useDeskBookingsQuery(me, filter, page);

  function change(changes: Record<string, string>, keepPage = false) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (!keepPage) next.delete("pagina"); // outro filtro começa da primeira página
        for (const [name, value] of Object.entries(changes)) {
          if (value) next.set(name, value);
          else next.delete(name);
        }
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  }

  let content;
  if (!data) {
    content = <OfficeState failed={isError && !isFetching} error={error} onRetry={refetch} />;
  } else if (data.data.length === 0) {
    content = (
      <div className="card">
        <h2>Nenhuma reserva aqui</h2>
        <p>Mude a busca ou os filtros. As reservas do site aparecem nesta lista na hora.</p>
        <button type="button" className="btn" onClick={() => setParams({})}>
          Limpar filtros
        </button>
      </div>
    );
  } else {
    content = (
      <BookingsTable
        bookings={data.data}
        onOpen={(id) => {
          setSaved("");
          change({ reserva: id }, true);
        }}
      />
    );
  }

  return (
    <OfficePage
      title="Reservas"
      subtitle="Quem vai, quem já pagou e o que falta conferir."
      action={
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => {
            setSaved("");
            setBooking(true);
          }}
        >
          Nova reserva
        </button>
      }
    >
      {booking && (
        <NewBooking
          me={me}
          onClose={() => setBooking(false)}
          onSaved={(made) => {
            setBooking(false);
            setSaved(savedText(made));
          }}
        />
      )}
      {open && (
        <BookingDialog key={open} me={me} id={open} onClose={() => change({ reserva: "" }, true)} />
      )}
      <div className="agenda__filters">
        <SearchField
          name="booking-search"
          label="Buscar"
          value={filter.search}
          onSearch={(busca) => change({ busca })}
        />
        <SelectField
          name="booking-period"
          label="Quando"
          value={period.address}
          onSelect={(periodo) => change({ periodo })}
        >
          {PERIODS.map(({ address, label }) => (
            <option key={address} value={address}>
              {label}
            </option>
          ))}
        </SelectField>
        <SelectField
          name="booking-situation"
          label="Situação"
          value={situation.address}
          onSelect={(situacao) => change({ situacao })}
        >
          {SITUATIONS.map(({ address, label }) => (
            <option key={address} value={address}>
              {label}
            </option>
          ))}
        </SelectField>
        <SelectField
          name="booking-tour"
          label="Passeio"
          value={filter.tour}
          onSelect={(passeio) => change({ passeio })}
        >
          <option value="">Todos</option>
          {TOURS.map(({ slug, name }) => (
            <option key={slug} value={slug}>
              {name}
            </option>
          ))}
        </SelectField>
      </div>
      <div className="list-head">
        <p role="status">{data && plural(data.total, "reserva", "reservas")}</p>
        <a className="btn" href={bookingsSheet(filter)} download>
          Baixar planilha
        </a>
      </div>
      <p className="saved" role="status">
        {saved}
      </p>
      {content}
      {data && (
        <Pages
          label="Páginas das reservas"
          page={page}
          last={Math.ceil(data.total / data.pageSize)}
          onPage={(next) => change({ pagina: next > 1 ? String(next) : "" }, true)}
        />
      )}
    </OfficePage>
  );
}

export default function Bookings() {
  const { me } = useAccount();
  if (!runsAgency(me)) return <Navigate to={LINKS.account} replace />;
  return <BookingsOf me={me} />;
}
