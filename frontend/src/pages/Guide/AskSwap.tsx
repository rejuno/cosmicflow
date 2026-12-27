// PEDIR TROCA (regra 16): vai para a dona, e até ela responder nada muda
import { useState } from "react";
import type { FormEvent } from "react";
import SubmitButton from "../../components/agency/SubmitButton";
import { useAskSwap } from "../../hooks/guide";
import { formatShortDate } from "../../lib/format";
import { FormError } from "../../services/account";
import type { NightDetail, Person } from "../../services/types";
import OfficeDialog from "../Office/OfficeDialog";
import TextArea from "./TextArea";

type Props = { me: Person; night: NightDetail; onClose: () => void; onDone: () => void };

export default function AskSwap({ me, night, onClose, onDone }: Props) {
  const [reason, setReason] = useState("");
  const { mutate, isPending, error } = useAskSwap(me, night.id);
  const fields = error instanceof FormError ? error.fields : {};

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutate(reason, { onSuccess: onDone });
  }
  return (
    <OfficeDialog title="Pedir troca de guia" onClose={onClose}>
      <p>
        {night.tour.name}, {formatShortDate(night.date)}. A dona escolhe quem vai no seu lugar. Até
        ela responder, a noite continua sua.
      </p>
      <form className="form" method="post" onSubmit={submit}>
        <TextArea
          name="reason"
          label="Motivo"
          required
          minLength={5}
          maxLength={300}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          error={fields.reason}
        />
        {error && !fields.reason && (
          <p className="form__error" role="alert">
            {error.message}
          </p>
        )}
        <div className="form__buttons">
          <button type="button" className="btn" onClick={onClose}>
            Voltar
          </button>
          <SubmitButton pending={isPending} label="Enviar pedido" waiting="Enviando…" />
        </div>
      </form>
    </OfficeDialog>
  );
}
