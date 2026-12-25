/*
 * ENTRAR
 * method="post": se a pessoa enviar antes de o JavaScript carregar, a senha não vai para o endereço.
 */
import { useState } from "react";
import type { FormEvent } from "react";
import Field from "../../components/agency/Field";
import SiteLink from "../../components/agency/SiteLink";
import SubmitButton from "../../components/agency/SubmitButton";
import { LINKS } from "../../content/links";
import { useSignIn } from "../../hooks/session";
import { agencyMeta } from "../../lib/meta";

export const meta = () =>
  agencyMeta({
    title: "Entre na sua conta · Trilha Celeste",
    description: "Veja suas noites reservadas, o roteiro e a previsão do céu.",
    image: "ceu-parque",
  });

export default function SignIn() {
  const { mutate, isPending, error } = useSignIn();
  const [forgot, setForgot] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    mutate({ email: String(form.get("email")), password: String(form.get("password")) });
  }

  return (
    <div className="access__panel">
      <h1>Entre na sua conta</h1>
      <nav className="access__tabs" aria-label="Entrar ou criar conta">
        <SiteLink to={LINKS.signIn} aria-current="page">
          Já sou cliente
        </SiteLink>
        <SiteLink to={LINKS.signUp}>Criar conta</SiteLink>
      </nav>
      <form className="form" method="post" onSubmit={submit}>
        <Field
          label="E-mail"
          name="email"
          type="email"
          autoComplete="username"
          placeholder="nome@exemplo.com"
          required
        />
        <Field
          label="Senha"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
        <button
          type="button"
          className="access__link"
          aria-expanded={forgot}
          onClick={() => setForgot(!forgot)}
        >
          Esqueci minha senha
        </button>
        {forgot && (
          <p className="access__note" role="status">
            Ainda não enviamos o link para criar outra senha. Essa parte chega junto com os e-mails
            do site.
          </p>
        )}
        {error && (
          <p className="form__error" role="alert">
            {error.message}
          </p>
        )}
        <SubmitButton pending={isPending} label="Entrar" waiting="Entrando…" />
      </form>
    </div>
  );
}
