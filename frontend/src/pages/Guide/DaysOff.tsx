// AS FOLGAS (regra 16): em um dia livre, o guia marca sozinho. Com passeio, ele pede a troca
import { useState } from "react";
import type { FormEvent } from "react";
import { Navigate } from "react-router";
import Field from "../../components/agency/Field";
import SubmitButton from "../../components/agency/SubmitButton";
import { LINKS } from "../../content/links";
import { useDayOff, useDaysOffQuery } from "../../hooks/guide";
import { useAccount } from "../../hooks/useAccount";
import { DAYS_AHEAD } from "../../lib/agenda";
import { addDays, capitalize, formatLongDate, todayInBrasilia } from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import { FormError } from "../../services/account";
import type { Person } from "../../services/types";
import OfficePage from "../Office/OfficePage";
import OfficeState from "../Office/OfficeState";
import "./guide.css";

export const meta = () =>
  agencyMeta({
    title: "Folgas · Trilha Celeste",
    description: "Os dias em que você não guia.",
    image: "ceu-parque",
  });

function Content({ me }: { me: Person }) {
  const { data: days, error, isError, isFetching, refetch } = useDaysOffQuery(me);
  const change = useDayOff(me);
  const [date, setDate] = useState("");
  const [saved, setSaved] = useState("");
  const today = todayInBrasilia();
  const fields = change.error instanceof FormError ? change.error.fields : {};
  if (!days) {
    return <OfficeState failed={isError && !isFetching} error={error} onRetry={refetch} />;
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved("");
    change.mutate(
      { date, off: true },
      {
        onSuccess: () => {
          setSaved(`Folga marcada: ${formatLongDate(date)}.`);
          setDate("");
        },
      },
    );
  }
  return (
    <>
      <p className="saved" role="status">
        {saved}
      </p>
      <div className="office-pair">
        <section className="card">
          <h2>Dias marcados</h2>
          {days.length === 0 && <p className="empty">Nenhuma folga marcada daqui para a frente.</p>}
          <ul className="days-off">
            {days.map((day) => (
              <li key={day}>
                <b>{capitalize(formatLongDate(day))}</b>
                <button
                  type="button"
                  className="btn"
                  disabled={change.isPending}
                  aria-label={`Tirar a folga de ${formatLongDate(day)}`}
                  onClick={() => {
                    setSaved("");
                    change.mutate(
                      { date: day, off: false },
                      { onSuccess: () => setSaved(`Folga tirada: ${formatLongDate(day)}.`) },
                    );
                  }}
                >
                  Tirar
                </button>
              </li>
            ))}
          </ul>
        </section>
        <section className="card">
          <h2>Marcar folga</h2>
          <p>Neste dia, a dona não consegue marcar um passeio para você.</p>
          <form className="form" method="post" onSubmit={submit}>
            <Field
              label="Dia"
              name="date"
              type="date"
              required
              min={addDays(today, 1)}
              max={addDays(today, DAYS_AHEAD)}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              error={fields.date}
            />
            {change.error && !fields.date && (
              <p className="form__error" role="alert">
                {change.error.message}
              </p>
            )}
            <div className="form__buttons">
              <SubmitButton pending={change.isPending} label="Marcar folga" waiting="Salvando…" />
            </div>
          </form>
        </section>
      </div>
    </>
  );
}

export default function DaysOff() {
  const { me } = useAccount();
  if (me.role !== "guide") return <Navigate to={LINKS.account} replace />;
  return (
    <OfficePage title="Folgas" subtitle="Os dias em que você não guia.">
      <Content me={me} />
    </OfficePage>
  );
}
