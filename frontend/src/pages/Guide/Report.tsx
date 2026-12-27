// O RELATÓRIO (regra 15): abre quando o passeio começa, e dá para corrigir depois
import { useState } from "react";
import type { FormEvent } from "react";
import SubmitButton from "../../components/agency/SubmitButton";
import { useSendReport } from "../../hooks/guide";
import { formatHour, formatMoment } from "../../lib/format";
import { REAL_SKY } from "../../lib/realSky";
import { FormError } from "../../services/account";
import type { NightDetail, Person, RealSky } from "../../services/types";
import TextArea from "./TextArea";

export default function Report({ me, night }: { me: Person; night: NightDetail }) {
  const { report, reportOpen } = night.work;
  const { mutate, isPending, isSuccess, error } = useSendReport(me, night.id);
  const [sky, setSky] = useState<RealSky | "">(report?.sky ?? "");
  const [seen, setSeen] = useState(report?.seen ?? "");
  const [issue, setIssue] = useState(report?.issue ?? "");
  const fields = error instanceof FormError ? error.fields : {};

  if (!reportOpen) {
    return (
      <section className="card">
        <h2>Relatório da noite</h2>
        <p className="empty">Abre quando o passeio começar, às {formatHour(night.startsAt)}.</p>
      </section>
    );
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sky) mutate({ sky, seen, ...(issue.trim() && { issue }) });
  }
  return (
    <section className="card">
      <h2>Relatório da noite</h2>
      {report && <p className="empty">Enviado em {formatMoment(report.date)}.</p>}
      <form className="form" method="post" onSubmit={submit}>
        <fieldset className="sky-choices">
          <legend>Como estava o céu?</legend>
          {(Object.keys(REAL_SKY) as RealSky[]).map((value) => (
            <label key={value}>
              <input
                type="radio"
                name="sky"
                required
                value={value}
                checked={sky === value}
                onChange={() => setSky(value)}
              />
              <span>{REAL_SKY[value]}</span>
            </label>
          ))}
        </fieldset>
        <TextArea
          name="seen"
          label="O que deu para ver"
          required
          minLength={5}
          maxLength={500}
          value={seen}
          onChange={(event) => setSeen(event.target.value)}
          error={fields.seen}
        />
        <TextArea
          name="issue"
          label="Algo que a dona precisa saber (opcional)"
          maxLength={500}
          value={issue}
          onChange={(event) => setIssue(event.target.value)}
          error={fields.issue}
        />
        {error && (
          <p className="form__error" role="alert">
            {error.message}
          </p>
        )}
        <p role="status">{isSuccess && !isPending && "Relatório salvo. A dona já pode ler."}</p>
        <div className="form__buttons">
          <SubmitButton
            pending={isPending}
            label={report ? "Salvar correção" : "Enviar relatório"}
            waiting="Salvando…"
          />
        </div>
      </form>
    </section>
  );
}
