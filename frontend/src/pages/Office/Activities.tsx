// AS ATIVIDADES: quem da equipe mudou o quê, e quando. A página fica no endereço
import { Navigate, useSearchParams } from "react-router";
import Face from "../../components/agency/Face";
import { LINKS } from "../../content/links";
import { runsAgency, useActivitiesQuery } from "../../hooks/agenda";
import { useAccount } from "../../hooks/useAccount";
import { formatMoment } from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import type { Activities, Person } from "../../services/types";
import OfficePage from "./OfficePage";
import OfficeState from "./OfficeState";

export const meta = () =>
  agencyMeta({
    title: "Atividades · Trilha Celeste",
    description: "Quem da equipe mudou o quê, e quando.",
    image: "ceu-parque",
  });

type ListProps = { activities: Activities; onPage: (page: number) => void };

function List({ activities: { data, page, pageSize, total }, onPage }: ListProps) {
  const last = Math.max(1, Math.ceil(total / pageSize));
  if (data.length === 0) {
    return (
      <section className="card">
        <h2>{total === 0 ? "Nada mudou ainda" : "Não há nada nesta página"}</h2>
        <p>Abra uma noite ou mude um preço, e a mudança aparece aqui.</p>
        {total > 0 && (
          <button type="button" className="btn" onClick={() => onPage(1)}>
            Ir para a primeira página
          </button>
        )}
      </section>
    );
  }
  return (
    <section className="card">
      <ul className="activities">
        {data.map(({ id, date, person, text }) => (
          <li key={id}>
            <Face name={person} />
            <div>
              <p>{text}</p>
              <small>
                {person}, <time dateTime={date}>{formatMoment(date)}</time>
              </small>
            </div>
          </li>
        ))}
      </ul>
      {last > 1 && (
        <nav className="activities__pages" aria-label="Páginas das atividades">
          <button
            type="button"
            className="btn"
            disabled={page <= 1}
            onClick={() => onPage(page - 1)}
          >
            Mais novas
          </button>
          <span aria-live="polite">
            Página {page} de {last}
          </span>
          <button
            type="button"
            className="btn"
            disabled={page >= last}
            onClick={() => onPage(page + 1)}
          >
            Mais antigas
          </button>
        </nav>
      )}
    </section>
  );
}

function ActivitiesOf({ me }: { me: Person }) {
  const [params, setParams] = useSearchParams();
  const asked = Number(params.get("pagina"));
  const page = Number.isInteger(asked) && asked >= 1 && asked <= 1000 ? asked : 1;
  const { data, error, isError, isFetching, refetch } = useActivitiesQuery(me, page);

  return (
    <OfficePage
      title="Atividades"
      subtitle="Quem mudou o quê, e quando. Ninguém consegue apagar, nem você."
    >
      {data ? (
        <List
          activities={data}
          onPage={(next) => setParams(next > 1 ? { pagina: String(next) } : {})}
        />
      ) : (
        <OfficeState failed={isError && !isFetching} error={error} onRetry={refetch} />
      )}
    </OfficePage>
  );
}

export default function ActivitiesPage() {
  const { me } = useAccount();
  if (!runsAgency(me)) return <Navigate to={LINKS.account} replace />;
  return <ActivitiesOf me={me} />;
}
