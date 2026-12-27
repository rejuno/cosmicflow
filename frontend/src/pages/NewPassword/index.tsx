// CRIAR OUTRA SENHA, ou a primeira, para quem foi convidado. O link chega por e-mail
import { useState } from "react";
import type { FormEvent } from "react";
import { useNavigate } from "react-router";
import Field from "../../components/agency/Field";
import PasswordRules from "../../components/agency/PasswordRules";
import SiteLink from "../../components/agency/SiteLink";
import SubmitButton from "../../components/agency/SubmitButton";
import { LINKS } from "../../content/links";
import { useResetPassword } from "../../hooks/session";
import { useIsInvite, useLinkCode } from "../../hooks/useLinkCode";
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
  const invite = useIsInvite();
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
        onSuccess: () =>
          navigate(LINKS.signIn, {
            replace: true,
            state: { newPassword: invite ? "created" : "changed" },
          }),
      },
    );
  }

  if (code === "" || badLink) {
    return (
      <div className="access__panel" role="alert">
        <h1>Este link não vale mais</h1>
        {invite ? (
          <>
            <p>
              O convite vale por 7 dias e só funciona uma vez. Já criou a senha? É só entrar. Senão,
              peça outro convite à agência.
            </p>
            <SiteLink to={LINKS.signIn} className="btn btn--primary">
              Entrar
            </SiteLink>
          </>
        ) : (
          <>
            <p>Cada link vale por 1 hora e só funciona uma vez. Peça outro, é rápido.</p>
            <SiteLink to={LINKS.forgot} className="btn btn--primary">
              Pedir outro link
            </SiteLink>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="access__panel">
      <h1>{invite ? "Boas-vindas à equipe" : "Crie outra senha"}</h1>
      <p>
        {invite
          ? "Crie a sua senha para entrar no sistema. Ninguém da agência consegue vê-la."
          : "Por segurança, a sua conta sai de todos os navegadores. Depois, entre com a senha nova."}
      </p>
      <form className="form" method="post" noValidate onSubmit={submit}>
        <Field
          label={invite ? "Senha" : "Senha nova"}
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
        <SubmitButton
          pending={isPending}
          label={invite ? "Criar a senha" : "Trocar a senha"}
          waiting="Salvando…"
        />
      </form>
    </div>
  );
}
