// MUDAR UMA NOITE: horário, guia e vagas. O servidor confere tudo de novo
import { useState } from "react";
import type { FormEvent } from "react";
import Field from "../../components/agency/Field";
import SelectField from "../../components/agency/SelectField";
import SubmitButton from "../../components/agency/SubmitButton";
import { useChangeNight, useNightOptionsQuery } from "../../hooks/agenda";
import { formatShortDate, formatTime, plural } from "../../lib/format";
import { FormError } from "../../services/account";
import type { NightDetail, Person } from "../../services/types";
import OfficeDialog from "./OfficeDialog";

type Props = {
  me: Person;
  night: NightDetail;
  onClose: () => void;
  onSaved: (notified: number) => void;
};

export default function EditNight({ me, night, onClose, onSaved }: Props) {
  const { data: options } = useNightOptionsQuery(me);
  const { mutate, isPending, error } = useChangeNight(me, night.id);
  const usual = formatTime(night.startsAt);
  const [time, setTime] = useState(usual);
  const [seats, setSeats] = useState(String(night.seats));
  const [guideId, setGuideId] = useState(night.guide.id);
  const fields = error instanceof FormError ? error.fields : {};
  const booked = night.bookings.length;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutate(
      { time, guideId, seats: Number(seats) },
      { onSuccess: ({ notified }) => onSaved(notified) },
    );
  }

  return (
    <OfficeDialog title="Editar noite" onClose={onClose}>
      <p>
        {night.tour.name}, {formatShortDate(night.date)}
      </p>
      <form className="form" method="post" onSubmit={submit}>
        <div className="form__fields">
          <Field
            label="Horário"
            name="time"
            type="time"
            required
            value={time}
            onChange={(event) => setTime(event.target.value)}
            error={fields.time}
          />
          <Field
            label="Vagas"
            name="seats"
            type="number"
            inputMode="numeric"
            required
            min={Math.max(night.takenSeats, 1)}
            max={30}
            value={seats}
            onChange={(event) => setSeats(event.target.value)}
            error={fields.seats}
          />
          <SelectField
            wide
            name="guideId"
            label="Guia"
            value={guideId}
            onSelect={setGuideId}
            error={fields.guideId}
          >
            {/* Enquanto a equipe não chega, só quem já guia a noite */}
            {(options?.guides ?? [night.guide]).map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </SelectField>
        </div>
        {booked > 0 && (
          <p className="office-dialog__note" role="status">
            {time !== usual
              ? `${plural(booked, "cliente vai", "clientes vão")} receber o novo horário por e-mail. `
              : ""}
            Para parar de vender esta noite, deixe{" "}
            {plural(night.takenSeats, "vaga, que é a", "vagas, que são as")} já{" "}
            {night.takenSeats === 1 ? "reservada" : "reservadas"}.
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
          <SubmitButton pending={isPending} label="Salvar" waiting="Salvando…" />
        </div>
      </form>
    </OfficeDialog>
  );
}
