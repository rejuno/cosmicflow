// ESQUECI MINHA SENHA: pede o link. A resposta é a mesma com ou sem conta, de propósito
import { useMutation } from "@tanstack/react-query";
import type { FormEvent } from "react";
import DemoButtons from "../../components/agency/DemoButtons";
import Field from "../../components/agency/Field";
import SiteLink from "../../components/agency/SiteLink";
import SubmitButton from "../../components/agency/SubmitButton";
import { LINKS } from "../../content/links";
import { HAS_DEMO } from "../../lib/options";
import { agencyMeta } from "../../lib/meta";
import { askNewPassword, FormError } from "../../services/account";

export const meta = () =>
  agencyMeta({
    title: "Esqueci minha senha · Trilha Celeste",
    description: "Receba por e-mail o link para criar outra senha.",
    image: "ceu-parque",
  });

export default function ForgotPassword() {
  const {
    mutate,
    isPending,
    error,
    data: canSend,
    variables: email,
    reset,
  } = useMutation({
    mutationFn: askNewPassword,
  });
  const emailError = error instanceof FormError ? error.fields.email : undefined;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutate(String(new FormData(event.currentTarget).get("email")).trim());
  }

  if (canSend) {
    return (
      <div className="access__panel" role="status">
        <h1>Veja seu e-mail</h1>
        <p>
          Se <b className="access__email">{email}</b> tiver uma conta, o link chega em instantes.
          Ele vale por 1 hora.
        </p>
        <p className="access__note">Não chegou? Olhe também a caixa de spam.</p>
        <button type="button" className="btn" onClick={reset}>
          Tentar com outro e-mail
        </button>
      </div>
    );
  }
  if (canSend === false) {
    return (
      <div className="access__panel">
        <div role="status">
          <h1>
            Ainda não enviamos <span className="whitespace-nowrap">e-mails</span>
          </h1>
          <p>
            Este site é um projeto de portfólio, e o envio de e-mails ainda não está ligado nele.
            Por isso, não dá para criar outra senha por aqui.
          </p>
        </div>
        {HAS_DEMO && (
          <section className="demo" aria-labelledby="demo-title">
            <h2 id="demo-title">Quer conhecer o sistema?</h2>
            <p>Entre sem cadastro nem senha. Os dados são inventados.</p>
            <DemoButtons />
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="access__panel">
      <h1>Esqueceu a senha?</h1>
      <p>Escreva o e-mail da sua conta. Enviamos um link para você criar outra.</p>
      <form className="form" method="post" onSubmit={submit}>
        <Field
          label="E-mail"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="nome@exemplo.com"
          error={emailError}
          required
        />
        {error && !emailError && (
          <p className="form__error" role="alert">
            {error.message}
          </p>
        )}
        <SubmitButton pending={isPending} label="Enviar o link" waiting="Enviando…" />
      </form>
      <SiteLink to={LINKS.signIn} className="access__link">
        Voltar para Entrar
      </SiteLink>
    </div>
  );
}
