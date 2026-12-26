/*
 * CRIAR CONTA, em 3 etapas. As três ficam no mesmo formulário: voltar não apaga nada.
 */
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Field from "../../components/agency/Field";
import SiteLink from "../../components/agency/SiteLink";
import SubmitButton from "../../components/agency/SubmitButton";
import { CheckIcon } from "../../components/agency/icons";
import { LINKS } from "../../content/links";
import { useBookingChoice } from "../../hooks/useBookingChoice";
import { useSignUp } from "../../hooks/session";
import { withChoice } from "../../lib/bookingChoice";
import { todayInBrasilia } from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import {
  checkSignUp,
  firstStepWithError,
  formatPhone,
  PASSWORD_RULES,
  STEPS,
  type Field as FieldName,
  type Fields,
} from "../../lib/signUp";
import { FormError } from "../../services/account";
import type { SignUpData } from "../../services/types";

export const meta = () =>
  agencyMeta({
    title: "Crie sua conta · Trilha Celeste",
    description: "Crie sua conta em 3 etapas para reservar uma noite de estrelas.",
    image: "ceu-parque",
  });

const LAST = STEPS.length - 1;

function StepList({ current }: { current: number }) {
  return (
    <ol className="steps">
      {STEPS.map(({ title }, i) => (
        <li
          key={title}
          className={i < current ? "steps__done" : undefined}
          aria-current={i === current ? "step" : undefined}
        >
          <i>{i < current ? <CheckIcon /> : i + 1}</i>
          <span>{title}</span>
        </li>
      ))}
    </ol>
  );
}

function toRequest(form: FormData): SignUpData {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  return {
    name: text("name"),
    birthDate: text("birthDate"),
    phone: text("phone"),
    city: text("city") || undefined,
    email: text("email"),
    password: String(form.get("password") ?? ""), // espaço também é senha
    emergencyContactName: text("emergencyContactName") || undefined,
    emergencyContactPhone: text("emergencyContactPhone") || undefined,
    notifyByEmail: form.has("notifyByEmail"),
    notifyByWhatsapp: form.has("notifyByWhatsapp"),
    acceptedTerms: form.has("acceptedTerms"),
  };
}

export default function SignUp() {
  const form = useRef<HTMLFormElement>(null);
  const choice = useBookingChoice();
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Fields>({});
  const [password, setPassword] = useState("");
  const [phones, setPhones] = useState({ phone: "", emergencyContactPhone: "" });
  // Para onde o foco vai depois que a tela muda: um campo com erro ou o título da etapa
  const focus = useRef<string | null>(null);
  const { mutate, isPending, error } = useSignUp();
  // O erro de um campo aparece no próprio campo. Aqui fica o que não é de nenhum
  const general =
    error instanceof FormError && firstStepWithError(error.fields) >= 0 ? null : error;

  useEffect(() => {
    if (!focus.current) return;
    form.current?.querySelector<HTMLElement>(focus.current)?.focus();
    focus.current = null;
  });

  function goTo(next: number) {
    setErrors({});
    setStep(next);
    focus.current = `[data-step="${next}"] h2`;
  }

  // Mostra os erros até a etapa dada e leva a pessoa ao primeiro. Diz se havia algum
  function showErrors(found: Fields, upTo: number): boolean {
    const wrong = firstStepWithError(found);
    if (wrong < 0 || wrong > upTo) return false;
    setStep(wrong);
    setErrors(found);
    const field = STEPS[wrong].fields.find((name) => found[name]);
    focus.current = `[name="${field}"]`;
    return true;
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values = Object.fromEntries(data) as Fields;
    if (showErrors(checkSignUp(values, todayInBrasilia()), step)) return;
    if (step < LAST) return goTo(step + 1);
    setErrors({});
    mutate(toRequest(data), {
      onError: (err) => void (err instanceof FormError && showErrors(err.fields, LAST)),
    });
  }

  const clear = (name: FieldName) => setErrors((all) => ({ ...all, [name]: undefined }));
  const field = (name: FieldName) => ({ name, error: errors[name], onInput: () => clear(name) });
  const phoneField = (name: "phone" | "emergencyContactPhone") => ({
    ...field(name),
    type: "tel",
    inputMode: "numeric" as const,
    placeholder: "(61) 99999-0000",
    value: phones[name],
    onChange: (event: { target: { value: string } }) =>
      setPhones({ ...phones, [name]: formatPhone(event.target.value) }),
  });

  return (
    <div className="access__panel access__panel--wide">
      <h1>Crie sua conta</h1>
      <StepList current={step} />
      <form ref={form} className="form" method="post" noValidate onSubmit={submit}>
        <section data-step="0" hidden={step !== 0}>
          <h2 tabIndex={-1}>Quem vai viajar com a gente?</h2>
          <p>Usamos estes dados na sua reserva e para falar com você.</p>
          <div className="form__fields">
            <Field
              {...field("name")}
              label="Nome completo"
              autoComplete="name"
              placeholder="Como no documento"
              wide
            />
            <Field
              {...field("birthDate")}
              label="Data de nascimento"
              type="date"
              autoComplete="bday"
            />
            <Field {...phoneField("phone")} label="WhatsApp" autoComplete="tel-national" />
            <Field
              {...field("city")}
              label="Cidade e estado (opcional)"
              autoComplete="address-level2"
              placeholder="Brasília, DF"
              wide
            />
          </div>
        </section>

        <section data-step="1" hidden={step !== 1}>
          <h2 tabIndex={-1}>Como você vai entrar?</h2>
          <p>
            É com este e-mail que você entra. As mensagens da agência também ficam na sua conta.
          </p>
          <div className="form__fields">
            <Field
              {...field("email")}
              label="E-mail"
              type="email"
              autoComplete="username"
              placeholder="nome@exemplo.com"
              wide
            />
            <Field
              {...field("password")}
              label="Crie uma senha"
              type="password"
              autoComplete="new-password"
              describedBy="password-rules"
              onChange={(event) => setPassword(event.target.value)}
            />
            <Field
              {...field("repeatPassword")}
              label="Repita a senha"
              type="password"
              autoComplete="new-password"
            />
          </div>
          <ul className="password-rules" id="password-rules">
            {PASSWORD_RULES.map(({ text, ok }) => (
              <li key={text} className={ok(password) ? "password-rules__ok" : undefined}>
                <CheckIcon />
                {text}
                {ok(password) && <span className="sr-only">: certo</span>}
              </li>
            ))}
          </ul>
        </section>

        <section data-step="2" hidden={step !== 2}>
          <h2 tabIndex={-1}>Para uma noite tranquila</h2>
          <p>Quem devemos avisar em uma emergência? Pode deixar para depois.</p>
          <div className="form__fields">
            <Field
              {...field("emergencyContactName")}
              label="Nome do contato (opcional)"
              autoComplete="off"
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
              <input type="checkbox" role="switch" name="notifyByEmail" defaultChecked />
            </label>
            <label>
              WhatsApp
              <input type="checkbox" role="switch" name="notifyByWhatsapp" />
            </label>
          </fieldset>
          <div>
            <label className="form__terms">
              <input
                type="checkbox"
                name="acceptedTerms"
                aria-invalid={errors.acceptedTerms ? true : undefined}
                aria-describedby="terms-error"
                onChange={() => clear("acceptedTerms")}
              />
              Li e aceito as regras de reserva e o uso dos meus dados.
            </label>
            <p className="field__error" id="terms-error">
              {errors.acceptedTerms}
            </p>
          </div>
          <details className="form__rules">
            <summary>Ler as regras</summary>
            <p>
              O pagamento é feito no dia. Você cancela sem custo até 48 horas antes ou, se a
              previsão do céu ficar ruim, até a hora do passeio. Seus dados servem só para a reserva
              e a sua segurança, e você pode pedir para apagar tudo.
            </p>
          </details>
        </section>

        {general && (
          <p className="form__error" role="alert">
            {general.message}
          </p>
        )}
        <div className="form__buttons">
          {step > 0 && (
            <button
              type="button"
              className="btn"
              disabled={isPending}
              onClick={() => goTo(step - 1)}
            >
              Voltar
            </button>
          )}
          <SubmitButton
            pending={isPending}
            label={step === LAST ? "Criar minha conta" : "Continuar"}
            waiting="Criando a conta…"
          />
        </div>
      </form>
      <p className="access__switch">
        Já tem conta? <SiteLink to={withChoice(LINKS.signIn, choice)}>Entrar</SiteLink>
      </p>
      <p className="access__note">
        A Trilha Celeste é uma agência fictícia, feita para um portfólio. Se quiser só testar, use
        dados inventados.
      </p>
    </div>
  );
}
