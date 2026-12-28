/*
 * CÉU E ALERTAS: a previsão de cada lugar, as noites em risco e quem recebe os avisos.
 * Quem confere o céu é um robô, duas vezes por dia. Esta tela diz quando ele veio pela última vez.
 */
import { useState } from "react";
import type { FormEvent } from "react";
import { Navigate } from "react-router";
import Face from "../../components/agency/Face";
import Field from "../../components/agency/Field";
import Score from "../../components/agency/Score";
import SiteLink from "../../components/agency/SiteLink";
import SubmitButton from "../../components/agency/SubmitButton";
import { LINKS } from "../../content/links";
import { runsAgency } from "../../hooks/agenda";
import {
  useChangeAlertEmail,
  useChangeLimit,
  useCheckSky,
  useSkyOfficeQuery,
} from "../../hooks/sky";
import { useAccount } from "../../hooks/useAccount";
import {
  formatDatePart,
  formatDay,
  formatHour,
  formatLongDate,
  formatMoment,
  formatScore,
  formatShortDate,
  plural,
} from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import { LEVEL_NAMES } from "../../lib/sky";
import { FormError } from "../../services/account";
import type { Person, SkyChecked, SkyOffice } from "../../services/types";
import OfficePage from "./OfficePage";
import OfficeState from "./OfficeState";
import "./sky.css";

export const meta = () =>
  agencyMeta({
    title: "Céu e alertas · Trilha Celeste",
    description: "A previsão das próximas noites e quem recebe os alertas.",
    image: "ceu-parque",
  });

const people = (count: number) => plural(count, "pessoa", "pessoas");

function checkedText({ nights, alerts, improved, unavailable }: SkyChecked): string {
  const missing = unavailable
    ? ` ${plural(unavailable, "noite ficou", "noites ficaram")} sem previsão agora.`
    : "";
  if (nights === 0) return `Nenhuma noite com reserva ou pedido de aviso.${missing}`;
  const news = [
    alerts > 0 && plural(alerts, "alerta novo para a equipe", "alertas novos para a equipe"),
    improved > 0 && plural(improved, "cliente avisado", "clientes avisados"),
  ].filter(Boolean);
  const result = news.length
    ? `${news.join(" e ")}.`
    : "Nenhum aviso novo: o que havia para avisar já foi avisado.";
  return `${plural(nights, "noite conferida", "noites conferidas")}. ${result}${missing}`;
}

function Forecast({ places }: Pick<SkyOffice, "places">) {
  return (
    <section className="card">
      <h2 id="forecast-title">Previsão por lugar</h2>
      <p>De hoje até 7 dias. Os quadros com contorno têm saída marcada.</p>
      {/* Em tela estreita a tabela rola: por isso, o teclado também precisa chegar nela */}
      <div className="forecast" role="region" aria-labelledby="forecast-title" tabIndex={0}>
        <table>
          <thead>
            <tr>
              <th scope="col">Lugar</th>
              {places[0]?.days.map(({ date }) => (
                <th key={date} scope="col">
                  {formatDatePart(date, { weekday: "short" })} <small>{formatDay(date)}</small>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {places.map(({ name, days }) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                {days.map(({ date, sky, night }) => {
                  const ready = sky.status === "available";
                  const score = ready ? formatScore(sky.score) : "–";
                  const label = ready ? LEVEL_NAMES.pt[sky.level] : "Sem nota";
                  const content = (
                    <>
                      <b>{score}</b> <small>{label.replace("Céu ", "")}</small>
                    </>
                  );
                  return (
                    <td key={date} data-level={ready ? sky.level : "none"}>
                      {night ? (
                        <SiteLink to={LINKS.night(night.id)}>
                          {content}
                          <span className="sr-only">
                            , {night.tour}, {formatLongDate(date)}
                          </span>
                        </SiteLink>
                      ) : (
                        <span>{content}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Risky({ risky, limit }: Pick<SkyOffice, "risky" | "limit">) {
  return (
    <section className="card">
      <h2>Noites abaixo do limite</h2>
      {risky.length === 0 ? (
        <p className="empty">
          Nenhuma noite em risco: nos próximos 7 dias, nenhuma noite com reserva está abaixo de{" "}
          {formatScore(limit)}.
        </p>
      ) : (
        <ul className="sky-list">
          {risky.map(({ id, date, startsAt, tour, sky, takenSeats }) => (
            <li key={id}>
              <span className="two-lines">
                <b>{tour.name}</b>
                <small>
                  {formatShortDate(date)}, {formatHour(startsAt)}. {people(takenSeats)}
                </small>
              </span>
              {sky && <Score sky={sky} />}
              <SiteLink
                to={LINKS.night(id)}
                className="btn"
                aria-label={`Decidir: ${tour.name}, ${formatShortDate(date)}`}
              >
                Decidir
              </SiteLink>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function Limit({ me, limit, onSaved }: { me: Person; limit: number; onSaved: () => void }) {
  const { mutate, isPending, error } = useChangeLimit(me);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("limit");
    mutate(Number(value), { onSuccess: onSaved });
  }
  return (
    <section className="card">
      <h2>Limite do alerta</h2>
      <p id="limit-help">
        Vale para a equipe. Para o cliente, céu fechado é sempre abaixo de {formatScore(4)}.
      </p>
      <form className="sky-limit" method="post" onSubmit={submit}>
        <Field
          key={limit}
          label="Avisar quando a nota ficar abaixo de"
          name="limit"
          type="number"
          inputMode="decimal"
          required
          min={1}
          max={9}
          step={0.5}
          defaultValue={limit}
          describedBy="limit-help"
          error={error instanceof FormError ? error.fields.limit : undefined}
        />
        <SubmitButton pending={isPending} label="Salvar" waiting="Salvando…" />
      </form>
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
    </section>
  );
}

function Receivers({ me, people: team }: { me: Person; people: SkyOffice["people"] }) {
  const { mutate, isPending, variables, error } = useChangeAlertEmail(me);
  return (
    <section className="card">
      <h2>Quem recebe os alertas</h2>
      <p>A dona recebe os de todas as noites. O guia, só os das noites dele.</p>
      <ul className="switches sky-people">
        {team.map(({ id, name, role, byEmail }) => (
          <li key={id}>
            <label>
              <Face name={name} />
              <span>
                {name}
                <small>{role === "owner" ? "Dona" : "Guia"}, por e-mail</small>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={isPending && variables.id === id ? variables.byEmail : byEmail}
                onChange={(event) => mutate({ id, byEmail: event.target.checked })}
              />
            </label>
          </li>
        ))}
      </ul>
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
    </section>
  );
}

function Alerts({ alerts }: Pick<SkyOffice, "alerts">) {
  return (
    <section className="card">
      <h2>Alertas já criados</h2>
      {alerts.length === 0 ? (
        <p className="empty">Nenhum alerta até agora.</p>
      ) : (
        <ul className="sky-list">
          {alerts.map(({ id, date, score, people: group, night, to }) => (
            <li key={id}>
              <span className="two-lines">
                <SiteLink to={LINKS.night(night.id)}>
                  {night.tour}, {formatShortDate(night.date)}
                </SiteLink>
                <small>
                  Nota {formatScore(score)}, {people(group)}.{" "}
                  {to.length ? `Para ${to.join(" e ")}.` : "Ninguém recebe alertas."}
                </small>
              </span>
              <time dateTime={date}>{formatMoment(date)}</time>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SkyOf({ me }: { me: Person }) {
  const { data, error, isError, isFetching, refetch } = useSkyOfficeQuery(me);
  const check = useCheckSky(me);
  const [saved, setSaved] = useState("");

  return (
    <OfficePage
      title="Céu e alertas"
      subtitle="Um robô confere o céu duas vezes por dia e avisa só quando algo muda."
      action={
        <button
          type="button"
          className="btn btn--primary"
          disabled={check.isPending}
          onClick={() => {
            setSaved("");
            check.mutate(undefined, { onSuccess: (result) => setSaved(checkedText(result)) });
          }}
        >
          {check.isPending ? "Conferindo…" : "Verificar agora"}
        </button>
      }
    >
      <p className="saved" role="status">
        {saved}
      </p>
      {check.error && (
        <p className="form__error" role="alert">
          {check.error.message}
        </p>
      )}
      {!data ? (
        <OfficeState failed={isError && !isFetching} error={error} onRetry={refetch} />
      ) : (
        <>
          {data.late && (
            <section className="card sky-late">
              <h2>O robô está atrasado</h2>
              <p>
                {data.checkedAt
                  ? `Ele veio pela última vez em ${formatMoment(data.checkedAt)}.`
                  : "Ele ainda não veio nenhuma vez."}{" "}
                Use “Verificar agora” e confira a tarefa “Vigia do céu” no GitHub.
              </p>
            </section>
          )}
          <Forecast places={data.places} />
          <Risky risky={data.risky} limit={data.limit} />
          <div className="office-pair">
            <Limit
              me={me}
              limit={data.limit}
              onSaved={() => setSaved("Limite salvo. Ele vale na próxima verificação.")}
            />
            <Receivers me={me} people={data.people} />
          </div>
          <Alerts alerts={data.alerts} />
          <p className="empty">
            {data.checkedAt
              ? `Última verificação: ${formatMoment(data.checkedAt)}.`
              : "Ainda não houve nenhuma verificação."}{" "}
            {!data.emailed &&
              (me.demoUntil
                ? "Na demonstração, os e-mails são simulados: nada é enviado."
                : "Este site ainda não envia e-mails: os alertas aparecem só aqui.")}
          </p>
        </>
      )}
    </OfficePage>
  );
}

export default function SkyPage() {
  const { me } = useAccount();
  if (!runsAgency(me)) return <Navigate to={LINKS.account} replace />;
  return <SkyOf me={me} />;
}
