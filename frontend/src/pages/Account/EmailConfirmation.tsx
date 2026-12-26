// Aparece em Conta até a pessoa abrir o link que chegou no e-mail. Nada fica bloqueado por isso
import { useMutation } from "@tanstack/react-query";
import { askConfirmation } from "../../services/account";

export default function EmailConfirmation({ email }: { email: string }) {
  const { mutate, isPending, error, data: canSend } = useMutation({ mutationFn: askConfirmation });

  return (
    <section className="card details-card" aria-labelledby="confirmation-title">
      <h2 id="confirmation-title">Confirme o seu e-mail</h2>
      <p>
        Assim sabemos que as mensagens chegam na pessoa certa. Você pode reservar mesmo sem isso.
      </p>
      {canSend === undefined && (
        <button type="button" className="btn" disabled={isPending} onClick={() => mutate()}>
          {isPending ? "Enviando…" : "Enviar o link"}
        </button>
      )}
      <p role="status">
        {canSend && `Enviamos para ${email}. O link vale por 24 horas.`}
        {canSend === false && "O envio de e-mails ainda não está ligado neste site."}
      </p>
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
    </section>
  );
}
