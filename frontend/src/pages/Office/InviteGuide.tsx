// CONVIDAR UM GUIA. A pessoa cria a própria senha por um link: a dona nunca a vê
import { useState } from "react";
import type { FormEvent } from "react";
import Field from "../../components/agency/Field";
import SubmitButton from "../../components/agency/SubmitButton";
import { useInviteGuide } from "../../hooks/agenda";
import { formatPhone } from "../../lib/signUp";
import { FormError } from "../../services/account";
import type { Person, TeamMember } from "../../services/types";
import OfficeDialog from "./OfficeDialog";

type Props = { me: Person; onClose: () => void; onSaved: (guide: TeamMember) => void };

export default function InviteGuide({ me, onClose, onSaved }: Props) {
  const { mutate, isPending, error } = useInviteGuide(me);
  const [phone, setPhone] = useState("");
  const fields = error instanceof FormError ? error.fields : {};

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name)).trim();
    mutate({ name: text("name"), email: text("email"), phone }, { onSuccess: onSaved });
  }

  return (
    <OfficeDialog title="Convidar guia" onClose={onClose}>
      <p>
        {me.demoUntil
          ? "Nesta demonstração nenhum e-mail é enviado, e o endereço vira um inventado."
          : "A pessoa recebe um link por e-mail para criar a própria senha. Ele vale por 7 dias."}
      </p>
      <form className="form" method="post" onSubmit={submit}>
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
        {error && !fields.email && (
          <p className="form__error" role="alert">
            {error.message}
          </p>
        )}
        <div className="form__buttons">
          <button type="button" className="btn" onClick={onClose}>
            Voltar
          </button>
          <SubmitButton pending={isPending} label="Convidar" waiting="Convidando…" />
        </div>
      </form>
    </OfficeDialog>
  );
}
