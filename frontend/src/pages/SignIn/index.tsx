/*
 * ENTRAR, em um passo ou dois: a conta da dona pede também o código do celular.
 * method="post": se a pessoa enviar antes de o JavaScript carregar, a senha não vai para o endereço.
 */
import { useState } from "react";
import type { FormEvent } from "react";
import { useLocation } from "react-router";
import DemoButtons from "../../components/agency/DemoButtons";
import Field from "../../components/agency/Field";
import SiteLink from "../../components/agency/SiteLink";
import SubmitButton from "../../components/agency/SubmitButton";
import { LINKS } from "../../content/links";
import { useSignIn, useVerifyCode } from "../../hooks/session";
import { useBookingChoice } from "../../hooks/useBookingChoice";
import { HAS_DEMO } from "../../lib/options";
import { withChoice } from "../../lib/bookingChoice";
import { agencyMeta } from "../../lib/meta";
import { FormError } from "../../services/account";

export const meta = () =>
  agencyMeta({
    title: "Entre na sua conta · Trilha Celeste",
    description: "Veja suas noites reservadas, o roteiro e a previsão do céu.",
    image: "ceu-parque",
  });

// startAgain: o tempo acabou ou houve erros demais, e a senha precisa ser digitada de novo
function CodeForm({ startAgain }: { startAgain: (message?: string) => void }) {
  const { mutate, isPending, error } = useVerifyCode();
  const [backup, setBackup] = useState(false);
  const codeError = error instanceof FormError ? error.fields.code : undefined;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code"));
    mutate(code, {
      onError: (err) => {
        const over = err instanceof FormError && err.status === 401 && !err.fields.code;
        if (over) startAgain(err.message);
      },
    });
  }

  return (
    <div className="access__panel">
      <h1>Falta o código</h1>
      <p>
        {backup
          ? "Digite um dos códigos reserva que você guardou. Cada um vale uma vez."
          : "Abra o aplicativo autenticador no celular e digite os 6 números."}
      </p>
      <form className="form" method="post" onSubmit={submit}>
        <Field
          key={String(backup)}
          label={backup ? "Código reserva" : "Código do celular"}
          name="code"
          inputMode={backup ? "text" : "numeric"}
          autoComplete={backup ? "off" : "one-time-code"}
          placeholder={backup ? "abcde-12345" : "000000"}
          maxLength={backup ? 14 : 7}
          error={codeError}
          autoFocus
          required
        />
        <button type="button" className="access__link" onClick={() => setBackup(!backup)}>
          {backup ? "Usar o código do celular" : "Estou sem o celular"}
        </button>
        {error && !codeError && (
          <p className="form__error" role="alert">
            {error.message}
          </p>
        )}
        <SubmitButton pending={isPending} label="Entrar" waiting="Conferindo…" />
      </form>
      <button type="button" className="access__link" onClick={() => startAgain()}>
        Voltar
      </button>
    </div>
  );
}

export default function SignIn() {
  const choice = useBookingChoice();
  const { state } = useLocation();
  const newPassword = (state as { newPassword?: "created" | "changed" } | null)?.newPassword;
  const { mutate, isPending, error } = useSignIn();
  const [needsCode, setNeedsCode] = useState(false);
  const [notice, setNotice] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setNotice("");
    mutate(
      { email: String(form.get("email")), password: String(form.get("password")) },
      { onSuccess: (person) => setNeedsCode(!person) },
    );
  }

  function startAgain(message = "") {
    setNotice(message);
    setNeedsCode(false);
  }

  if (needsCode) return <CodeForm startAgain={startAgain} />;

  return (
    <div className="access__panel">
      <h1>Entre na sua conta</h1>
      <nav className="access__tabs" aria-label="Entrar ou criar conta">
        <SiteLink to={withChoice(LINKS.signIn, choice)} aria-current="page">
          Já sou cliente
        </SiteLink>
        <SiteLink to={withChoice(LINKS.signUp, choice)}>Criar conta</SiteLink>
      </nav>
      {newPassword && (
        <p className="access__done" role="status">
          {newPassword === "created"
            ? "Senha criada. Agora é só entrar."
            : "Senha trocada. Entre com a nova."}
        </p>
      )}
      {choice && <p>Depois de entrar, você volta para a noite que escolheu.</p>}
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
        <SiteLink to={LINKS.forgot} className="access__link">
          Esqueci minha senha
        </SiteLink>
        {(error || notice) && (
          <p className="form__error" role="alert">
            {error?.message ?? notice}
          </p>
        )}
        <SubmitButton pending={isPending} label="Entrar" waiting="Entrando…" />
      </form>
      {HAS_DEMO && (
        <section className="demo" aria-labelledby="demo-title">
          <h2 id="demo-title">Só quer conhecer?</h2>
          <p>Entre sem cadastro. Os dados são inventados, e a cópia é só sua por 24 horas.</p>
          <DemoButtons />
        </section>
      )}
    </div>
  );
}
