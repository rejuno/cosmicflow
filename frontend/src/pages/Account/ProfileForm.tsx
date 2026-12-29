// CORRIGIR OS PRÓPRIOS DADOS. Quem confere cada campo é o servidor
import { useState } from "react";
import type { FormEvent } from "react";
import Field from "../../components/agency/Field";
import LoadError from "../../components/agency/LoadError";
import SubmitButton from "../../components/agency/SubmitButton";
import { useProfileQuery, useSaveProfile } from "../../hooks/privacy";
import { formatPhone } from "../../lib/signUp";
import { FormError } from "../../services/account";
import type { Person, Profile } from "../../services/types";

function Form({ me, profile }: { me: Person; profile: Profile }) {
  const { mutate, isPending, isSuccess, error, reset } = useSaveProfile(me);
  const [phones, setPhones] = useState({
    phone: profile.phone ?? "",
    emergencyContactPhone: profile.emergencyContactPhone ?? "",
  });
  const errors = error instanceof FormError ? error.fields : {};

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim();
    mutate({
      name: text("name"),
      phone: text("phone"),
      birthDate: text("birthDate") || null,
      city: text("city") || null,
      emergencyContactName: text("emergencyContactName") || null,
      emergencyContactPhone: text("emergencyContactPhone") || null,
      notifyByEmail: data.has("notifyByEmail"),
      notifyByWhatsapp: data.has("notifyByWhatsapp"),
    });
  }

  const field = (name: keyof Profile) => ({ name, error: errors[name] });
  const phoneField = (name: keyof typeof phones) => ({
    ...field(name),
    type: "tel",
    inputMode: "numeric" as const,
    placeholder: "(61) 99999-0000",
    value: phones[name],
    onChange: (event: { target: { value: string } }) =>
      setPhones({ ...phones, [name]: formatPhone(event.target.value) }),
  });

  return (
    // Mudou algo depois de salvar: o "Salvo" já não é verdade
    <form
      className="form"
      method="post"
      noValidate
      onSubmit={submit}
      onChange={() => isSuccess && reset()}
    >
      <div className="form__fields">
        <Field
          {...field("name")}
          label="Nome completo"
          autoComplete="name"
          defaultValue={profile.name}
          wide
        />
        <Field {...phoneField("phone")} label="WhatsApp" autoComplete="tel-national" />
        <Field
          {...field("birthDate")}
          label="Data de nascimento"
          type="date"
          autoComplete="bday"
          defaultValue={profile.birthDate ?? ""}
        />
        <Field
          {...field("city")}
          label="Cidade e estado (opcional)"
          autoComplete="address-level2"
          defaultValue={profile.city ?? ""}
          wide
        />
        <Field
          {...field("emergencyContactName")}
          label="Contato de emergência (opcional)"
          autoComplete="off"
          defaultValue={profile.emergencyContactName ?? ""}
        />
        <Field
          {...phoneField("emergencyContactPhone")}
          label="Telefone do contato (opcional)"
          autoComplete="off"
        />
      </div>
      <fieldset className="switches">
        <legend>Avisar mudanças no céu e na data por</legend>
        <label>
          E-mail
          <input
            type="checkbox"
            role="switch"
            name="notifyByEmail"
            defaultChecked={profile.notifyByEmail}
          />
        </label>
        <label>
          WhatsApp
          <input
            type="checkbox"
            role="switch"
            name="notifyByWhatsapp"
            defaultChecked={profile.notifyByWhatsapp}
          />
        </label>
      </fieldset>
      {error && (
        <p className="form__error" role="alert">
          {Object.keys(errors).length > 0 ? "Confira os campos marcados." : error.message}
        </p>
      )}
      <div className="form__buttons">
        <SubmitButton pending={isPending} label="Salvar" waiting="Salvando…" />
      </div>
      <p role="status">{isSuccess && "Pronto, seus dados foram salvos."}</p>
    </form>
  );
}

export default function ProfileForm({ me }: { me: Person }) {
  const { data, error, refetch } = useProfileQuery(me);
  return (
    <section className="panel own-data" aria-labelledby="profile-title">
      <h2 id="profile-title">Corrigir meus dados</h2>
      {data ? (
        <Form me={me} profile={data} />
      ) : error ? (
        <LoadError
          message="Não conseguimos buscar seus dados agora."
          error={error}
          onRetry={() => void refetch()}
        />
      ) : (
        <p>Buscando…</p>
      )}
    </section>
  );
}
