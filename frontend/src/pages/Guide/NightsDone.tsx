// AS NOITES FEITAS: quem veio, como estava o céu e os relatórios que faltam
import { useState } from "react";
import { Navigate } from "react-router";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { useNightsDoneQuery } from "../../hooks/guide";
import { useAccount } from "../../hooks/useAccount";
import { formatPercent, formatShortDate, plural } from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import { REAL_SKY } from "../../lib/realSky";
import type { NightsDone as Data, Person } from "../../services/types";
import OfficePage from "../Office/OfficePage";
import OfficeState from "../Office/OfficeState";
import Pages from "../Office/Pages";
import "./guide.css";

export const meta = () =>
  agencyMeta({
    title: "Noites feitas · Trilha Celeste",
    description: "As noites que você guiou, quem veio e os relatórios.",
    image: "ceu-parque",
  });

const PAGE = 10;

function Numbers({ nights, came, presence, toReport }: Data["numbers"]) {
  return (
    <dl className="numbers">
      <div>
        <dt>Noites guiadas</dt>
        <dd>{nights}</dd>
      </div>
      <div>
        <dt>Pessoas que vieram</dt>
        <dd>{came}</dd>
        {presence !== null && (
          <dd className="numbers__note">{formatPercent(presence)} das que você marcou</dd>
        )}
      </div>
      <div>
        <dt>Relatórios a fazer</dt>
        <dd>{toReport}</dd>
        <dd className="numbers__note">
          {toReport === 0 ? "Tudo em dia" : "Escreva enquanto lembra"}
        </dd>
      </div>
    </dl>
  );
}

function Table({ rows }: { rows: Data["data"] }) {
  return (
    <table className="office-table">
      <thead>
        <tr>
          <th scope="col">Data</th>
          <th scope="col">Passeio</th>
          <th scope="col">Vieram</th>
          <th scope="col">Céu</th>
          <th scope="col">Relatório</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(({ id, date, tour, people, came, sky }) => (
          <tr key={id}>
            <td>{formatShortDate(date)}</td>
            <td>
              <SiteLink to={LINKS.night(id)}>{tour.name}</SiteLink>
            </td>
            <td>
              {came} de {plural(people, "pessoa", "pessoas")}
            </td>
            <td>{sky ? REAL_SKY[sky] : "Não contado"}</td>
            <td>
              <SiteLink
                to={`${LINKS.night(id)}&parte=relatorio`}
                className="link"
                aria-label={`${sky ? "Ver" : "Fazer"} o relatório de ${formatShortDate(date)}`}
              >
                {sky ? "Ver" : "Fazer"}
              </SiteLink>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function List({ me }: { me: Person }) {
  const { data, error, isError, isFetching, refetch } = useNightsDoneQuery(me);
  const [page, setPage] = useState(1);
  if (!data) {
    return <OfficeState failed={isError && !isFetching} error={error} onRetry={refetch} />;
  }
  if (data.data.length === 0) {
    return <p className="card empty">Depois do seu primeiro passeio, ele aparece aqui.</p>;
  }
  return (
    <>
      <Numbers {...data.numbers} />
      <Table rows={data.data.slice((page - 1) * PAGE, page * PAGE)} />
      <Pages
        label="Páginas das noites"
        page={page}
        last={Math.ceil(data.data.length / PAGE)}
        names={["Mais novas", "Mais antigas"]}
        onPage={setPage}
      />
    </>
  );
}

export default function NightsDone() {
  const { me } = useAccount();
  if (me.role !== "guide") return <Navigate to={LINKS.account} replace />;
  return (
    <OfficePage title="Noites feitas" subtitle="Quem veio, como estava o céu e os relatórios.">
      <List me={me} />
    </OfficePage>
  );
}
