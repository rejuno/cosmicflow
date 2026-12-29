/*
 * BAIXAR E APAGAR (LGPD). Baixar vale para todos. Apagar, só para clientes: a conta de quem
 * trabalha aqui é a dona que encerra, porque há noites ligadas a ela.
 */
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent } from "react";
import Field from "../../components/agency/Field";
import SiteLink from "../../components/agency/SiteLink";
import SubmitButton from "../../components/agency/SubmitButton";
import { LINKS } from "../../content/links";
import { FormError } from "../../services/account";
import { eraseAccount, MY_DATA_FILE } from "../../services/privacy";
import type { Person } from "../../services/types";

function Erase({ onErased }: { onErased: () => void }) {
  const [asking, setAsking] = useState(false);
  const { mutate, isPending, error } = useMutation({
    mutationFn: eraseAccount,
    onSuccess: onErased,
  });
  const wrongPassword = error instanceof FormError ? error.fields.password : undefined;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutate(String(new FormData(event.currentTarget).get("password")));
  }

  if (!asking) {
    return (
      <button type="button" className="btn btn--danger" onClick={() => setAsking(true)}>
        Apagar minha conta
      </button>
    );
  }
  return (
    <form className="form" method="post" onSubmit={submit}>
      <p>
        <b>Isto não tem volta.</b> Seu nome, contatos, mensagens e recados somem agora. As reservas
        antigas ficam no caixa da agência, sem dizer de quem eram.
      </p>
      <Field
        label="Sua senha, para confirmar"
        name="password"
        type="password"
        autoComplete="current-password"
        error={wrongPassword}
        autoFocus
        required
      />
      {error && !wrongPassword && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
      <div className="form__buttons">
        <button type="button" className="btn" disabled={isPending} onClick={() => setAsking(false)}>
          Voltar
        </button>
        <SubmitButton pending={isPending} label="Apagar para sempre" waiting="Apagando…" danger />
      </div>
    </form>
  );
}

export default function OwnData({ me, onErased }: { me: Person; onErased: () => void }) {
  return (
    <section className="panel own-data" aria-labelledby="own-data-title">
      <h2 id="own-data-title">Privacidade</h2>
      <p>
        Você pode baixar um arquivo com tudo o que guardamos sobre você.{" "}
        <SiteLink to={LINKS.privacy} className="own-data__link">
          Ver o que guardamos e por quê
        </SiteLink>
        .
      </p>
      <a className="btn" href={MY_DATA_FILE} download>
        Baixar meus dados
      </a>
      {me.role === "customer" &&
        (me.demoUntil ? (
          <p>
            Em uma conta de verdade, aqui também fica o botão de apagar a conta. A desta
            demonstração some sozinha em 24 horas.
          </p>
        ) : (
          <Erase onErased={onErased} />
        ))}
    </section>
  );
}
