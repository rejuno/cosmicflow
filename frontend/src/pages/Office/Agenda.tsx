/*
 * A AGENDA DA DONA: as noites de um mês, no calendário ou em lista. No celular, só em lista.
 * O mês e os filtros ficam no endereço: dá para voltar, recarregar e guardar o link.
 */
import { useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import SelectField from "../../components/agency/SelectField";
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
import NewNight from "./NewNight";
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

function AgendaOf({ me }: { me: Person }) {
  const [params, setParams] = useSearchParams();
  const today = todayInBrasilia();
  const month = chooseMonth(params.get("mes"), today);
  const mode = params.get("modo") === "lista" ? "lista" : "mes";
  const team = useTeamQuery(me).data?.data ?? [];
  const { data, error, isError, isFetching, refetch } = useAgendaQuery(me, month);

  // Um filtro que não existe mais vale como "todos"
  const tour = TOURS.find(({ slug }) => slug === params.get("passeio"))?.slug ?? "";
  const guide = team.find(({ id }) => id === params.get("guia"))?.id ?? "";
  const nights = filterNights(data ?? [], { tour, guide });
  const { first, last } = monthLimits(today);
  // null: a janela está fechada. Vazio: aberta sem um dia escolhido
  const [opening, setOpening] = useState<string | null>(null);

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
        <MonthGrid month={month} today={today} nights={nights} onOpen={setOpening} />
        <div className="agenda__phone">
          <NightsTable nights={nights} filtered={Boolean(tour || guide)} />
        </div>
      </>
    );
  }

  return (
    <OfficePage
      title="Agenda"
      subtitle="Todas as noites, com guia, vagas e previsão do céu."
      action={
        <button type="button" className="btn btn--primary" onClick={() => setOpening("")}>
          Abrir nova noite
        </button>
      }
    >
      {opening !== null && <NewNight me={me} date={opening} onClose={() => setOpening(null)} />}
      <div className="agenda__filters">
        <SelectField
          name="agenda-tour"
          label="Passeio"
          value={tour}
          onSelect={(value) => change("passeio", value)}
        >
          <option value="">Todos</option>
          {TOURS.map(({ slug, name }) => (
            <option key={slug} value={slug}>
              {name}
            </option>
          ))}
        </SelectField>
        <SelectField
          name="agenda-guide"
          label="Guia"
          value={guide}
          onSelect={(value) => change("guia", value)}
        >
          <option value="">Toda a equipe</option>
          {team.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </SelectField>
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
