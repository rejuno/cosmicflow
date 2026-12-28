/*
 * O FINANCEIRO: recebido, a conferir e previsto. As somas são do banco: a tela só mostra.
 * O período fica no endereço, como os filtros das reservas.
 */
import { Navigate, useSearchParams } from "react-router";
import SelectField from "../../components/agency/SelectField";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { runsAgency } from "../../hooks/agenda";
import { useFinanceQuery } from "../../hooks/finance";
import { useAccount } from "../../hooks/useAccount";
import { SERIES, stack, totalOf } from "../../lib/finance";
import { formatDay, formatPercent, formatPrice, plural } from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import { financeSheet } from "../../services/finance";
import type { Finance as Data, FinancePeriod, FinanceTour, Person } from "../../services/types";
import OfficePage from "./OfficePage";
import OfficeState from "./OfficeState";
import WeeksChart from "./WeeksChart";
import "./finance.css";

export const meta = () =>
  agencyMeta({
    title: "Financeiro · Trilha Celeste",
    description: "O que a agência recebeu, o que falta conferir e o que está previsto.",
    image: "ceu-parque",
  });

const PERIODS: { value: FinancePeriod; address: string; label: string }[] = [
  { value: "month", address: "", label: "Este mês" },
  { value: "last_month", address: "mes-passado", label: "Mês passado" },
  { value: "last_60_days", address: "60-dias", label: "Últimos 60 dias" },
  { value: "next_30_days", address: "proximos-30-dias", label: "Próximos 30 dias" },
];
const METHODS = { pix: "Pix", card: "Cartão", cash: "Dinheiro" };
const people = (count: number) => plural(count, "pessoa", "pessoas");

function Numbers({ totals }: { totals: Data["totals"] }) {
  const { receivedCents, toCheckCents, forecastCents, toCheck, averageCents } = totals;
  return (
    <dl className="numbers numbers--four">
      <div>
        <dt>Recebido</dt>
        <dd>{formatPrice(receivedCents)}</dd>
        <dd className="numbers__note">Pagamentos registrados</dd>
      </div>
      <div>
        <dt>A conferir</dt>
        <dd>{formatPrice(toCheckCents)}</dd>
        <dd className="numbers__note">
          {toCheck > 0 ? (
            <SiteLink to={LINKS.bookingsToCheck} className="link">
              {plural(toCheck, "reserva sem registro", "reservas sem registro")}
            </SiteLink>
          ) : (
            "Nenhuma reserva sem registro"
          )}
        </dd>
      </div>
      <div>
        <dt>Previsto</dt>
        <dd>{formatPrice(forecastCents)}</dd>
        <dd className="numbers__note">Reservas que ainda vão acontecer</dd>
      </div>
      <div>
        <dt>Média por pessoa</dt>
        <dd>{averageCents === null ? "Sem dados" : formatPrice(averageCents)}</dd>
        <dd className="numbers__note">Sem contar quem faltou</dd>
      </div>
    </dl>
  );
}

function ByTour({ tours }: { tours: FinanceTour[] }) {
  const top = Math.max(...tours.map(totalOf), 1);
  return (
    <section className="card" aria-labelledby="by-tour">
      <h2 id="by-tour">Por passeio</h2>
      <ul className="finance__bars">
        {tours.map((tour) => (
          <li key={tour.slug}>
            <b>{tour.name}</b>
            <b>{formatPrice(totalOf(tour))}</b>
            <svg viewBox="0 0 400 10" preserveAspectRatio="none" aria-hidden="true">
              {stack(tour, top, 400).map(({ key, className, start, size }) => (
                <rect key={key} className={className} x={start} width={size} height="10" />
              ))}
            </svg>
            <small>
              {plural(tour.nights, "noite", "noites")}, {people(tour.people)}.{" "}
              {SERIES.filter(({ key }) => tour[key] > 0)
                .map(({ key, name }) => `${name}: ${formatPrice(tour[key])}`)
                .join(". ")}
            </small>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ByMethod({ methods, total }: { methods: Data["byMethod"]; total: number }) {
  return (
    <section className="card" aria-labelledby="by-method">
      <h2 id="by-method">Por forma de pagamento</h2>
      {total === 0 ? (
        <p className="empty">Nenhum pagamento registrado neste período.</p>
      ) : (
        <ul className="finance__bars">
          {methods.map(({ method, receivedCents, payments }) => (
            <li key={method}>
              <b>{METHODS[method]}</b>
              <b>{formatPrice(receivedCents)}</b>
              <svg viewBox="0 0 400 10" preserveAspectRatio="none" aria-hidden="true">
                <rect className="is-received" width={(receivedCents / total) * 400} height="10" />
              </svg>
              <small>
                {formatPercent(receivedCents / total)} do recebido, em{" "}
                {plural(payments, "pagamento", "pagamentos")}
              </small>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Nights({ totals }: { totals: Data["totals"] }) {
  const list = [
    ["Noites na agenda", totals.nights],
    ["Noites canceladas", totals.cancelledNights],
    ["Reservas canceladas", `${totals.cancelledBookings} de ${totals.bookings}`],
    ["Pessoas que faltaram", totals.missedPeople],
  ];
  return (
    <section className="card" aria-labelledby="period-nights">
      <h2 id="period-nights">Noites do período</h2>
      <dl className="finance__facts">
        {list.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function FinanceOf({ me }: { me: Person }) {
  const [params, setParams] = useSearchParams();
  // Um período que não existe vale como o primeiro
  const period =
    PERIODS.find(({ address }) => address === (params.get("periodo") ?? "")) ?? PERIODS[0]!;
  const { data, error, isError, isFetching, refetch } = useFinanceQuery(me, period.value);

  return (
    <OfficePage
      title="Financeiro"
      subtitle="Tudo é pago no local. Os valores contam pela data do passeio."
    >
      <div className="finance__top">
        <SelectField
          name="finance-period"
          label="Período"
          value={period.address}
          onSelect={(address) =>
            setParams(address ? { periodo: address } : {}, {
              replace: true,
              preventScrollReset: true,
            })
          }
        >
          {PERIODS.map(({ address, label }) => (
            <option key={address} value={address}>
              {label}
            </option>
          ))}
        </SelectField>
        <p role="status">
          {data && `De ${formatDay(data.period.from)} a ${formatDay(data.period.to)}`}
        </p>
        <a className="btn" href={financeSheet(period.value)} download>
          Baixar planilha
        </a>
      </div>
      {!data ? (
        <OfficeState failed={isError && !isFetching} error={error} onRetry={refetch} />
      ) : (
        <>
          <Numbers totals={data.totals} />
          <WeeksChart weeks={data.weeks} />
          <div className="office-pair">
            <ByTour tours={data.byTour} />
            <ByMethod methods={data.byMethod} total={data.totals.receivedCents} />
          </div>
          <Nights totals={data.totals} />
        </>
      )}
    </OfficePage>
  );
}

export default function Finance() {
  const { me } = useAccount();
  if (!runsAgency(me)) return <Navigate to={LINKS.account} replace />;
  return <FinanceOf me={me} />;
}
