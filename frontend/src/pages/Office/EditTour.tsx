// MUDAR UM PASSEIO: preço, vagas de costume e resumo. O preço combinado em cada reserva não muda
import type { FormEvent } from "react";
import Field from "../../components/agency/Field";
import SubmitButton from "../../components/agency/SubmitButton";
import { useChangeTour } from "../../hooks/agenda";
import { FormError } from "../../services/account";
import type { OfficeTour, Person } from "../../services/types";
import OfficeDialog from "./OfficeDialog";

type Props = { me: Person; tour: OfficeTour; onClose: () => void; onSaved: () => void };

export default function EditTour({ me, tour, onClose, onSaved }: Props) {
  const { mutate, isPending, error } = useChangeTour(me, tour.slug);
  const fields = error instanceof FormError ? error.fields : {};

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    mutate(
      {
        priceCents: Number(data.get("price")) * 100,
        defaultSeats: Number(data.get("defaultSeats")),
        summary: String(data.get("summary")).trim(),
      },
      { onSuccess: onSaved },
    );
  }

  return (
    <OfficeDialog title={tour.name} onClose={onClose}>
      <form className="form" method="post" onSubmit={submit}>
        <div className="form__fields">
          <Field
            label="Preço por pessoa (R$)"
            name="price"
            type="number"
            inputMode="numeric"
            required
            min={1}
            max={5000}
            step={1}
            defaultValue={tour.priceCents / 100}
            error={fields.priceCents}
          />
          <Field
            label="Vagas por noite"
            name="defaultSeats"
            type="number"
            inputMode="numeric"
            required
            min={1}
            max={30}
            defaultValue={tour.defaultSeats}
            error={fields.defaultSeats}
          />
          <div className="field field--wide">
            <label htmlFor="field-summary">Resumo na página inicial</label>
            <textarea
              id="field-summary"
              name="summary"
              rows={3}
              required
              minLength={20}
              maxLength={200}
              defaultValue={tour.summary}
              aria-invalid={fields.summary ? true : undefined}
              aria-describedby={fields.summary ? "field-summary-error" : undefined}
            />
            {fields.summary && (
              <p className="field__error" id="field-summary-error">
                {fields.summary}
              </p>
            )}
          </div>
        </div>
        <p className="office-dialog__note">
          O preço novo vale só para reservas novas. As vagas valem para as noites que você abrir
          daqui em diante.
        </p>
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
