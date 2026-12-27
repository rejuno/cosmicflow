// OS CLIENTES: busca, ordem e páginas no servidor. Tudo fica no endereço, como em Reservas
import { Navigate, useSearchParams } from "react-router";
import SelectField from "../../components/agency/SelectField";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { runsAgency } from "../../hooks/agenda";
import { useCustomersQuery } from "../../hooks/desk";
import { useAccount } from "../../hooks/useAccount";
import { choosePage } from "../../lib/desk";
import { formatPrice, formatShortDate, plural } from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import { customersSheet } from "../../services/desk";
import type { CustomersFilter, DeskCustomer, Person } from "../../services/types";
import OfficePage from "./OfficePage";
import OfficeState from "./OfficeState";
import Pages from "./Pages";
import SearchField from "./SearchField";

export const meta = () =>
  agencyMeta({
    title: "Clientes · Trilha Celeste",
    description: "Quem já viajou com a Trilha Celeste e quem vai em breve.",
    image: "ceu-parque",
  });

function visit({ nextTrip, lastTrip }: DeskCustomer) {
  if (nextTrip) return { label: "Próximo passeio", date: formatShortDate(nextTrip) };
  if (lastTrip) return { label: "Última visita", date: formatShortDate(lastTrip) };
  return { label: "Ainda não foi", date: "" };
}

function CustomersTable({ customers }: { customers: DeskCustomer[] }) {
  return (
    <table className="office-table office-table--people">
      <caption className="sr-only">Clientes</caption>
      <thead>
        <tr>
          <th scope="col">Cliente</th>
          <th scope="col">WhatsApp</th>
          <th scope="col">Passeios</th>
          <th scope="col">Já pagou</th>
          <th scope="col">Visita</th>
        </tr>
      </thead>
      <tbody>
        {customers.map((customer) => {
          const { label, date } = visit(customer);
          return (
            <tr key={customer.id}>
              <td>
                <span className="two-lines">
                  <SiteLink to={LINKS.customer(customer.id)}>{customer.name}</SiteLink>
                  <small>{customer.email}</small>
                </span>
              </td>
              <td>{customer.phone ?? "Não informado"}</td>
              <td>{plural(customer.trips, "passeio", "passeios")}</td>
              <td>{formatPrice(customer.paidCents)}</td>
              <td>
                <span className="two-lines">
                  {date && <b>{date}</b>}
                  <small>{label}</small>
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function CustomersOf({ me }: { me: Person }) {
  const [params, setParams] = useSearchParams();
  const filter: CustomersFilter = {
    search: (params.get("busca") ?? "").slice(0, 80),
    order: params.get("ordem") === "novos" ? "newest" : "name",
  };
  const page = choosePage(params.get("pagina"));
  const { data, error, isError, isFetching, refetch } = useCustomersQuery(me, filter, page);

  const change = (name: string, value: string) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.delete("pagina");
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );

  let content;
  if (!data) {
    content = <OfficeState failed={isError && !isFetching} error={error} onRetry={refetch} />;
  } else if (data.data.length === 0) {
    content = (
      <div className="card">
        <h2>Ninguém encontrado</h2>
        <p>Um cliente aparece aqui quando cria a conta no site ou quando você reserva por ele.</p>
        <button type="button" className="btn" onClick={() => setParams({})}>
          Limpar busca
        </button>
      </div>
    );
  } else {
    content = <CustomersTable customers={data.data} />;
  }

  return (
    <OfficePage title="Clientes" subtitle="Quem já viajou com a agência e quem vai em breve.">
      <div className="agenda__filters">
        <SearchField
          name="customers-search"
          label="Buscar"
          value={filter.search}
          onSearch={(text) => change("busca", text)}
        />
        <SelectField
          name="customers-order"
          label="Ordem"
          value={filter.order}
          onSelect={(order) => change("ordem", order === "newest" ? "novos" : "")}
        >
          <option value="name">Nome</option>
          <option value="newest">Mais novos</option>
        </SelectField>
      </div>
      <div className="list-head">
        <p role="status">{data && plural(data.total, "cliente", "clientes")}</p>
        <a className="btn" href={customersSheet(filter)} download>
          Baixar planilha
        </a>
      </div>
      {content}
      {data && (
        <Pages
          label="Páginas dos clientes"
          page={page}
          last={Math.ceil(data.total / data.pageSize)}
          onPage={(next) => {
            const address = new URLSearchParams(params);
            address.set("pagina", String(next));
            setParams(address, { preventScrollReset: true });
          }}
        />
      )}
    </OfficePage>
  );
}

export default function Customers() {
  const { me } = useAccount();
  if (!runsAgency(me)) return <Navigate to={LINKS.account} replace />;
  return <CustomersOf me={me} />;
}
