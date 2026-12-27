/*
 * RESERVAR POR ALGUÉM: quem ligou ou escreveu. O servidor usa a mesma função da reserva do site,
 * então as vagas, o preço e as recusas são os mesmos.
 */
import { useRef, useState } from "react";
import type { FormEvent } from "react";
import Field from "../../components/agency/Field";
import SelectField from "../../components/agency/SelectField";
import SubmitButton from "../../components/agency/SubmitButton";
import { useBookForCustomer, useCustomersQuery } from "../../hooks/desk";
import { useNextNightsQuery } from "../../hooks/queries";
import { formatHour, formatPrice, formatShortDate, plural } from "../../lib/format";
import { formatPhone } from "../../lib/signUp";
import { FormError } from "../../services/account";
import type { DeskBookingDetail, Night, Person } from "../../services/types";
import Tabs from "../Account/Tabs";
import OfficeDialog from "./OfficeDialog";
import OfficeState from "./OfficeState";
import SearchField from "./SearchField";

const MAX_PEOPLE = 8; // o mesmo limite do site
const SHOWN = 5;
type Chosen = { id: string; name: string };

function PickCustomer({
  me,
  chosen,
  onChoose,
  error,
}: {
  me: Person;
  chosen: Chosen | null;
  onChoose: (customer: Chosen | null) => void;
  error?: string;
}) {
  const [search, setSearch] = useState("");
  const { data, isError } = useCustomersQuery(me, { search, order: "name" }, 1);
  const list = data?.data.slice(0, SHOWN) ?? [];

  if (chosen) {
    return (
      <div className="chosen">
        <p>
          Para <b>{chosen.name}</b>
        </p>
        <button type="button" className="btn" onClick={() => onChoose(null)}>
          Trocar
        </button>
      </div>
    );
  }
  return (
    <>
      <SearchField name="customer-search" label="Buscar cliente" value="" onSearch={setSearch} />
      <ul className="pick" aria-label="Clientes encontrados">
        {list.map(({ id, name, email, phone }) => (
          <li key={id}>
            <button type="button" onClick={() => onChoose({ id, name })}>
              <b>{name}</b>
              <small>{phone ?? email}</small>
            </button>
          </li>
        ))}
      </ul>
      <p className="office-dialog__note" role="status">
        {isError && "Não conseguimos buscar agora. Tente de novo."}
        {data && data.total === 0 && "Ninguém encontrado. Escolha Cliente novo para cadastrar."}
        {data && data.total > SHOWN && `E mais ${data.total - SHOWN}. Escreva para achar.`}
      </p>
      {error && <p className="field__error">{error}</p>}
    </>
  );
}

const WHO = [
  { value: "known", label: "Já é cliente" },
  { value: "new", label: "Cliente novo" },
] as const;

type FormProps = {
  me: Person;
  nights: Night[];
  nightId: string | undefined;
  customer: Chosen | undefined;
  onClose: () => void;
  onSaved: (booking: DeskBookingDetail) => void;
};

function BookingForm({ me, nights, nightId, customer, onClose, onSaved }: FormProps) {
  const { mutate, isPending, error } = useBookForCustomer(me);
  const [who, setWho] = useState<"known" | "new">("known");
  const [chosen, setChosen] = useState<Chosen | null>(customer ?? null);
  const [missing, setMissing] = useState(false);
  const [phone, setPhone] = useState("");
  const [selected, setSelected] = useState(nightId ?? nights[0]?.id ?? "");
  const [people, setPeople] = useState(2);
  // Repetir o mesmo pedido usa a mesma chave, e o servidor devolve a reserva que já fez
  const attempt = useRef({ request: "", key: "" });

  // A agenda pode mudar com a janela aberta
  const night = nights.find(({ id }) => id === selected) ?? nights[0];
  const most = Math.min(MAX_PEOPLE, night?.freeSeats ?? 1);
  const count = Math.min(people, most);
  const fields = error instanceof FormError ? error.fields : {};
  const shown = Object.keys(fields).some((name) => ["name", "email", "phone"].includes(name));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!night) return;
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim();
    setMissing(who === "known" && !chosen);
    if (who === "known" && !chosen) return;
    const person =
      who === "known" && chosen
        ? { customerId: chosen.id }
        : { name: text("name"), email: text("email"), phone };
    const request = {
      nightId: night.id,
      people: count,
      seenPriceCents: night.tour.priceCents,
      ...person,
    };
    const written = JSON.stringify(request);
    if (attempt.current.request !== written) {
      attempt.current = { request: written, key: crypto.randomUUID() };
    }
    mutate({ ...request, idempotencyKey: attempt.current.key }, { onSuccess: onSaved });
  }

  if (!night) {
    return (
      <>
        <p>Nenhuma noite com vaga agora. Abra uma noite na agenda para reservar.</p>
        <button type="button" className="btn" onClick={onClose}>
          Voltar
        </button>
      </>
    );
  }
  return (
    <form className="form" method="post" onSubmit={submit}>
      <div className="form__fields">
        <SelectField
          wide
          name="nightId"
          label="Noite"
          value={night.id}
          onSelect={setSelected}
          error={fields.nightId}
        >
          {nights.map(({ id, date, startsAt, tour, freeSeats }) => (
            <option key={id} value={id}>
              {formatShortDate(date)}, {formatHour(startsAt)}: {tour.name} (
              {plural(freeSeats, "vaga", "vagas")})
            </option>
          ))}
        </SelectField>
        <SelectField
          wide
          name="people"
          label="Pessoas"
          value={String(count)}
          onSelect={(value) => setPeople(Number(value))}
          error={fields.people}
        >
          {Array.from({ length: most }, (_, i) => (
            <option key={i} value={i + 1}>
              {plural(i + 1, "pessoa", "pessoas")}
            </option>
          ))}
        </SelectField>
      </div>
      {!customer && <Tabs label="Quem vai" options={WHO} selected={who} onSelect={setWho} />}
      {who === "known" ? (
        <div className="picker">
          <PickCustomer
            me={me}
            chosen={chosen}
            onChoose={setChosen}
            error={fields.customerId ?? (missing ? "Escolha o cliente" : undefined)}
          />
        </div>
      ) : (
        <div className="form__fields">
          <Field
            wide
            label="Nome e sobrenome"
            name="name"
            autoComplete="off"
            required
            maxLength={120}
            error={fields.name}
          />
          <Field
            label="E-mail"
            name="email"
            type="email"
            autoComplete="off"
            required
            error={fields.email}
          />
          <Field
            label="WhatsApp"
            name="phone"
            type="tel"
            autoComplete="off"
            required
            placeholder="(62) 99999-0000"
            value={phone}
            onChange={(event) => setPhone(formatPhone(event.target.value))}
            error={fields.phone}
          />
        </div>
      )}
      <p className="booking-total">
        Total <b>{formatPrice(count * night.tour.priceCents)}</b>
        <small>Pago no local, no dia do passeio</small>
      </p>
      {error && !shown && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
      <div className="form__buttons">
        <button type="button" className="btn" onClick={onClose}>
          Voltar
        </button>
        <SubmitButton pending={isPending} label="Reservar" waiting="Reservando…" />
      </div>
    </form>
  );
}

type Props = {
  me: Person;
  nightId?: string;
  customer?: Chosen;
  onClose: () => void;
  onSaved: (booking: DeskBookingDetail) => void;
};

export default function NewBooking({ me, nightId, customer, onClose, onSaved }: Props) {
  const { data, error, isError, isFetching, refetch } = useNextNightsQuery();
  return (
    <OfficeDialog title="Nova reserva" onClose={onClose}>
      {data ? (
        <BookingForm
          me={me}
          nights={data.filter(({ freeSeats }) => freeSeats > 0)}
          nightId={nightId}
          customer={customer}
          onClose={onClose}
          onSaved={onSaved}
        />
      ) : (
        <>
          <OfficeState failed={isError && !isFetching} error={error} onRetry={refetch} />
          <button type="button" className="btn" onClick={onClose}>
            Voltar
          </button>
        </>
      )}
    </OfficeDialog>
  );
}
