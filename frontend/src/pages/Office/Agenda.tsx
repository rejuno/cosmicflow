/*
 * A AGENDA DA DONA: as noites de um mês, no calendário ou em lista. No celular, só em lista.
 * O mês e os filtros ficam no endereço: dá para voltar, recarregar e guardar o link.
 */
import { Navigate, useSearchParams } from "react-router";
import { LINKS } from "../../content/links";
import { TOURS } from "../../content/tours";
import { runsAgency, useAgendaQuery, useTeamQuery } from "../../hooks/agenda";
import { useAccount } from "../../hooks/useAccount";
import { chooseMonth, filterNights, monthLimits } from "../../lib/agenda";
import { formatDatePart, todayInBrasilia } from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import { addMonths } from "../../lib/month";
import type { Person } from "../../services/types";
import Tabs from "../Account/Tabs";
import MonthGrid from "./MonthGrid";
import NightsTable from "./NightsTable";
import OfficePage from "./OfficePage";
import OfficeState from "./OfficeState";

export const meta = () =>
  agencyMeta({
    title: "Agenda · Trilha Celeste",
    description: "As noites da Trilha Celeste, com guia, vagas e previsão do céu.",
    image: "ceu-parque",
  });

const MODES = [
  { value: "mes", label: "Mês" },
  { value: "lista", label: "Lista" },
] as const;

type SelectProps = {
  id: string;
  label: string;
  all: string;
  value: string;
  options: { value: string; label: string }[];
  onSelect: (value: string) => void;
};

function Select({ id, label, all, value, options, onSelect }: SelectProps) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(event) => onSelect(event.target.value)}>
        <option value="">{all}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}

function AgendaOf({ me }: { me: Person }) {
  const [params, setParams] = useSearchParams();
  const today = todayInBrasilia();
  const month = chooseMonth(params.get("mes"), today);
  const mode = params.get("modo") === "lista" ? "lista" : "mes";
  const { data: team = [] } = useTeamQuery(me);
  const { data, error, isError, isFetching, refetch } = useAgendaQuery(me, month);

  // Um filtro que não existe mais vale como "todos"
  const tour = TOURS.find(({ slug }) => slug === params.get("passeio"))?.slug ?? "";
  const guide = team.find(({ id }) => id === params.get("guia"))?.id ?? "";
  const nights = filterNights(data ?? [], { tour, guide });
  const { first, last } = monthLimits(today);

  function change(name: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace: true, preventScrollReset: true });
  }

  let content;
  if (!data) {
    content = <OfficeState failed={isError && !isFetching} error={error} onRetry={refetch} />;
  } else if (mode === "lista") {
    content = <NightsTable nights={nights} filtered={Boolean(tour || guide)} />;
  } else {
    content = (
      <>
        <MonthGrid month={month} today={today} nights={nights} />
        <div className="agenda__phone">
          <NightsTable nights={nights} filtered={Boolean(tour || guide)} />
        </div>
      </>
    );
  }

  return (
    <OfficePage title="Agenda" subtitle="Todas as noites, com guia, vagas e previsão do céu.">
      <div className="agenda__filters">
        <Select
          id="agenda-tour"
          label="Passeio"
          all="Todos"
          value={tour}
          options={TOURS.map(({ slug, name }) => ({ value: slug, label: name }))}
          onSelect={(value) => change("passeio", value)}
        />
        <Select
          id="agenda-guide"
          label="Guia"
          all="Toda a equipe"
          value={guide}
          options={team.map(({ id, name }) => ({ value: id, label: name }))}
          onSelect={(value) => change("guia", value)}
        />
      </div>
      <div className="agenda__month">
        <h2 aria-live="polite">
          {formatDatePart(`${month}-01`, { month: "long" })} <em>{month.slice(0, 4)}</em>
        </h2>
        <div className="arrows">
          <button
            type="button"
            aria-label="Mês anterior"
            disabled={month <= first}
            onClick={() => change("mes", addMonths(month, -1))}
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Próximo mês"
            disabled={month >= last}
            onClick={() => change("mes", addMonths(month, 1))}
          >
            →
          </button>
        </div>
        <Tabs
          label="Formato"
          options={MODES}
          selected={mode}
          onSelect={(value) => change("modo", value === "lista" ? value : "")}
        />
      </div>
      {content}
    </OfficePage>
  );
}

export default function Agenda() {
  const { me } = useAccount();
  if (!runsAgency(me)) return <Navigate to={LINKS.account} replace />;
  return <AgendaOf me={me} />;
}
