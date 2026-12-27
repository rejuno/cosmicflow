/*
 * ABRIR UMA NOITE, ou uma por semana. Quem decide o que entra é o servidor:
 * esta tela envia o pedido e mostra o que foi aberto e o que foi pulado.
 */
import { useState } from "react";
import type { FormEvent } from "react";
import Field from "../../components/agency/Field";
import SelectField from "../../components/agency/SelectField";
import SiteLink from "../../components/agency/SiteLink";
import SubmitButton from "../../components/agency/SubmitButton";
import { LINKS } from "../../content/links";
import { useNightOptionsQuery, useOpenNights } from "../../hooks/agenda";
import { DAYS_AHEAD } from "../../lib/agenda";
import { addDays, formatShortDate, plural, todayInBrasilia } from "../../lib/format";
import { FormError } from "../../services/account";
import type { NewNights, NightOptions, NightsResult, Person } from "../../services/types";
import OfficeDialog from "./OfficeDialog";
import OfficeState from "./OfficeState";

const REPEAT = [1, 2, 4, 8, 12];
const USUAL_TIME = "20:00"; // para um passeio que nunca teve uma noite

type FormProps = {
  options: NightOptions;
  date: string;
  pending: boolean;
  error: Error | null;
  onSend: (data: NewNights) => void;
  onClose: () => void;
};

function NightForm({ options, date, pending, error, onSend, onClose }: FormProps) {
  const { tours, guides } = options;
  // Horário, vagas e guia de costume. Trocar o passeio troca os três
  const usual = (slug: string) => {
    const tour = tours.find((t) => t.slug === slug);
    return {
      tour: slug,
      time: tour?.time ?? USUAL_TIME,
      seats: String(tour?.defaultSeats ?? ""),
      guideId: tour?.guideId ?? guides[0]?.id ?? "",
    };
  };
  const [form, setForm] = useState({ ...usual(tours[0]?.slug ?? ""), date, weeks: "1" });
  const set = (name: keyof typeof form) => (value: string) =>
    setForm((old) => ({ ...old, [name]: value }));
  const fields = error instanceof FormError ? error.fields : {};
  const today = todayInBrasilia();
  const weeks = Number(form.weeks);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSend({ ...form, seats: Number(form.seats), weeks });
  }

  return (
    <form className="form" method="post" onSubmit={submit}>
      <div className="form__fields">
        <SelectField
          wide
          name="tour"
          label="Passeio"
          value={form.tour}
          onSelect={(slug) => setForm((old) => ({ ...old, ...usual(slug) }))}
          error={fields.tour}
        >
          {tours.map(({ slug, name }) => (
            <option key={slug} value={slug}>
              {name}
            </option>
          ))}
        </SelectField>
        <Field
          label="Data"
          name="date"
          type="date"
          required
          min={today}
          max={addDays(today, DAYS_AHEAD)}
          value={form.date}
          onChange={(event) => set("date")(event.target.value)}
          error={fields.date}
        />
        <Field
          label="Horário"
          name="time"
          type="time"
          required
          value={form.time}
          onChange={(event) => set("time")(event.target.value)}
          error={fields.time}
        />
        <SelectField
          name="guideId"
          label="Guia"
          value={form.guideId}
          onSelect={set("guideId")}
          error={fields.guideId}
        >
          {guides.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </SelectField>
        <Field
          label="Vagas"
          name="seats"
          type="number"
          inputMode="numeric"
          required
          min={1}
          max={30}
          value={form.seats}
          onChange={(event) => set("seats")(event.target.value)}
          error={fields.seats}
        />
        <SelectField
          wide
          name="weeks"
          label="Repetir"
          value={form.weeks}
          onSelect={set("weeks")}
          error={fields.weeks}
        >
          {REPEAT.map((count) => (
            <option key={count} value={count}>
              {count === 1 ? "Só esta noite" : `Toda semana, ${count} noites`}
            </option>
          ))}
        </SelectField>
      </div>
      {weeks > 1 && (
        <p className="office-dialog__note">
          {form.date &&
            `A última será em ${formatShortDate(addDays(form.date, (weeks - 1) * 7))}. `}
          Se uma data já estiver ocupada, ela é pulada e as outras são abertas.
        </p>
      )}
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
      <div className="form__buttons">
        <button type="button" className="btn" onClick={onClose}>
          Voltar
        </button>
        <SubmitButton
          pending={pending}
          label={weeks > 1 ? "Abrir noites" : "Abrir noite"}
          waiting="Abrindo…"
        />
      </div>
    </form>
  );
}

type ResultProps = { result: NightsResult; sent: NewNights; guide: string; onClose: () => void };

function Result({ result: { created, skipped }, sent, guide, onClose }: ResultProps) {
  const reasons = {
    guide_busy: `${guide} já tem um passeio`,
    guide_day_off: `${guide} marcou folga`,
    tour_repeated: "este passeio já tem uma saída",
  };
  return (
    <>
      <p>
        {created.length > 1 ? "Já aparecem" : "Já aparece"} para os clientes:{" "}
        <b>{created.map(formatShortDate).join("; ")}</b>.
      </p>
      {skipped.length > 0 && (
        <section className="skipped">
          <h3>{plural(skipped.length, "data pulada", "datas puladas")}</h3>
          <ul>
            {skipped.map(({ date, reason }) => (
              <li key={date}>
                <b>{formatShortDate(date)}</b>: {reasons[reason]}
              </li>
            ))}
          </ul>
        </section>
      )}
      <div className="form__buttons">
        <button type="button" className="btn" onClick={onClose}>
          Fechar
        </button>
        <SiteLink
          className="btn btn--primary"
          to={LINKS.agendaOf({ date: created[0]!, tour: { slug: sent.tour } })}
          onClick={onClose}
        >
          Ver na agenda
        </SiteLink>
      </div>
    </>
  );
}

// date: o dia escolhido no calendário; vazio quando a janela abre pelo botão
export default function NewNight({
  me,
  date = "",
  onClose,
}: {
  me: Person;
  date?: string;
  onClose: () => void;
}) {
  const options = useNightOptionsQuery(me);
  const { mutate, data: result, variables: sent, isPending, error } = useOpenNights(me);

  if (result && sent) {
    const guide = options.data?.guides.find(({ id }) => id === sent.guideId)?.name ?? "O guia";
    const title = plural(result.created.length, "noite aberta", "noites abertas");
    return (
      <OfficeDialog title={title} onClose={onClose}>
        <Result result={result} sent={sent} guide={guide} onClose={onClose} />
      </OfficeDialog>
    );
  }
  return (
    <OfficeDialog title="Abrir nova noite" onClose={onClose}>
      {options.data ? (
        <NightForm
          options={options.data}
          date={date}
          pending={isPending}
          error={error}
          onSend={(data) => mutate(data)}
          onClose={onClose}
        />
      ) : (
        <>
          <OfficeState
            failed={options.isError && !options.isFetching}
            error={options.error}
            onRetry={options.refetch}
          />
          <button type="button" className="btn" onClick={onClose}>
            Voltar
          </button>
        </>
      )}
    </OfficeDialog>
  );
}
