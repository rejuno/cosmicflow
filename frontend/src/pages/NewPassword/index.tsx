// CRIAR OUTRA SENHA, pelo link que chegou no e-mail. Depois, a pessoa entra com a senha nova
import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router";
import Field from "../../components/agency/Field";
import PasswordRules from "../../components/agency/PasswordRules";
import SiteLink from "../../components/agency/SiteLink";
import SubmitButton from "../../components/agency/SubmitButton";
import { LINKS } from "../../content/links";
import { useResetPassword } from "../../hooks/session";
import { useLinkCode } from "../../hooks/useLinkCode";
import { agencyMeta } from "../../lib/meta";
import { PASSWORD_RULES } from "../../lib/signUp";
import { FormError } from "../../services/account";

export const meta = () =>
  agencyMeta({
    title: "Crie outra senha · Trilha Celeste",
    description: "Escolha a nova senha da sua conta.",
    image: "ceu-parque",
  });

export default function NewPassword() {
  const code = useLinkCode();
  const navigate = useNavigate();
  const { mutate, isPending, error } = useResetPassword();
  const [password, setPassword] = useState("");
  const [problem, setProblem] = useState<{ password?: string; repeat?: string }>({});
  const fields = error instanceof FormError ? error.fields : {};
  // Usado, vencido ou incompleto: só um link novo resolve
  const badLink = error instanceof FormError && error.status === 400 && !fields.password;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const repeated = new FormData(event.currentTarget).get("repeatPassword");
    const found = {
      password: PASSWORD_RULES.every(({ ok }) => ok(password))
        ? undefined
        : "A senha ainda não cumpre os três itens abaixo.",
      repeat: repeated === password ? undefined : "As duas senhas precisam ser iguais.",
    };
    setProblem(found);
    if (found.password || found.repeat) return;
    mutate(
      { code: code ?? "", password },
      {
        // replace: voltar não abre de novo um link que já não vale
        onSuccess: () => navigate(LINKS.signIn, { replace: true, state: { newPassword: true } }),
      },
    );
  }

  if (code === "" || badLink) {
    return (
      <div className="access__panel" role="alert">
        <h1>Este link não vale mais</h1>
        <p>Cada link vale por 1 hora e só funciona uma vez. Peça outro, é rápido.</p>
        <SiteLink to={LINKS.forgot} className="btn btn--primary">
          Pedir outro link
        </SiteLink>
      </div>
    );
  }

  return (
    <div className="access__panel">
      <h1>Crie outra senha</h1>
      <p>Por segurança, a sua conta sai de todos os navegadores. Depois, entre com a senha nova.</p>
      <form className="form" method="post" noValidate onSubmit={submit}>
        <Field
          label="Senha nova"
          name="password"
          type="password"
          autoComplete="new-password"
          describedBy="password-rules"
          error={problem.password ?? fields.password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <PasswordRules password={password} />
        <Field
          label="Repita a senha"
          name="repeatPassword"
          type="password"
          autoComplete="new-password"
          error={problem.repeat}
        />
        {error && !fields.password && (
          <p className="form__error" role="alert">
            {error.message}
          </p>
        )}
        <SubmitButton pending={isPending} label="Trocar a senha" waiting="Trocando…" />
      </form>
    </div>
  );
}
