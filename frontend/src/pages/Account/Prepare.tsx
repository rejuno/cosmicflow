// PREPARAR: quem vai, o recado para o guia, o contato de emergência e a lista do que levar
import type { FormEvent } from "react";
import Field from "../../components/agency/Field";
import SubmitButton from "../../components/agency/SubmitButton";
import { TOURS } from "../../content/tours";
import { useSaveTravelers } from "../../hooks/bookings";
import { usePacked } from "../../hooks/usePacked";
import { packingItems } from "../../lib/bookings";
import { FormError } from "../../services/account";
import type { BookingDetail, Person } from "../../services/types";

function Travelers({ me, booking }: { me: Person; booking: BookingDetail }) {
  const { mutate, isPending, isSuccess, error } = useSaveTravelers(me, booking.id);
  const { people, travelers, guideNote, emergencyContact } = booking;
  const fields = error instanceof FormError ? error.fields : {};
  const names = Array.from({ length: people }, (_, i) => travelers[i] ?? (i ? "" : me.name));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const read = (name: string) => String(data.get(name) ?? "").trim();
    mutate({
      travelers: names.map((_, i) => read(`travelers.${i}`)),
      guideNote: read("guideNote") || undefined,
      emergencyContactName: read("emergencyContactName") || undefined,
      emergencyContactPhone: read("emergencyContactPhone") || undefined,
    });
  }

  return (
    <form className="panel form" method="post" noValidate onSubmit={submit}>
      <h2>Quem vai</h2>
      {names.map((name, i) => (
        <Field
          key={i}
          label={i ? `Pessoa ${i + 1}` : "Responsável"}
          name={`travelers.${i}`}
          defaultValue={name}
          maxLength={80}
          autoComplete="off"
          required
          error={fields[`travelers.${i}`]}
        />
      ))}
      <div className="field">
        <label htmlFor="field-guideNote">Recado para o guia (opcional)</label>
        <textarea
          id="field-guideNote"
          name="guideNote"
          rows={2}
          maxLength={300}
          placeholder="Ex.: vamos com uma criança de 7 anos"
          defaultValue={guideNote ?? ""}
        />
      </div>
      <h3>Contato de emergência</h3>
      <p>Alguém que não vai no passeio. Vale para todas as suas viagens.</p>
      <div className="form__fields">
        <Field
          label="Nome do contato"
          name="emergencyContactName"
          defaultValue={emergencyContact?.name}
          autoComplete="off"
          error={fields.emergencyContactName}
        />
        <Field
          label="Telefone com DDD"
          name="emergencyContactPhone"
          type="tel"
          defaultValue={emergencyContact?.phone}
          autoComplete="off"
          error={fields.emergencyContactPhone}
        />
      </div>
      {error && (
        <p className="form__error" role="alert">
          {Object.keys(fields).length > 0 ? "Confira os campos marcados." : error.message}
        </p>
      )}
      <div className="form__buttons">
        <SubmitButton pending={isPending} label="Salvar quem vai" waiting="Salvando…" />
        <p role="status">{isSuccess && "Salvo. O guia vai receber esta lista."}</p>
      </div>
    </form>
  );
}

function Packing({ booking }: { booking: BookingDetail }) {
  const { items: packed, toggle } = usePacked(booking.id);
  const tour = TOURS.find(({ slug }) => slug === booking.night.tour.slug);
  if (!tour) return null;
  const items = packingItems(tour.bring);

  return (
    <fieldset className="panel packing">
      <legend>O que levar</legend>
      <p>
        {items.filter((item) => packed.includes(item)).length} de {items.length} separados
      </p>
      {items.map((item) => (
        <label key={item}>
          <input type="checkbox" checked={packed.includes(item)} onChange={() => toggle(item)} />
          {item}
        </label>
      ))}
      <p>Esta lista fica só neste navegador.</p>
    </fieldset>
  );
}

export default function Prepare(props: { me: Person; booking: BookingDetail }) {
  return (
    <>
      <Travelers {...props} />
      <Packing booking={props.booking} />
    </>
  );
}
