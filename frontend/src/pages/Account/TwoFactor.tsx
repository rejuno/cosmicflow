/*
 * O CÓDIGO DO CELULAR DA DONA: ativar, guardar os códigos reserva e trocar de celular.
 * Ativar: senha → QR Code e primeiro código → códigos reserva, que aparecem uma vez só.
 */
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import Field from "../../components/agency/Field";
import QrCode from "../../components/agency/QrCode";
import SubmitButton from "../../components/agency/SubmitButton";
import { useActivateTwoFactor, useRemoveTwoFactor } from "../../hooks/session";
import { FormError, setUpTwoFactor } from "../../services/account";

const PASSWORD = {
  label: "Sua senha",
  name: "password",
  type: "password",
  autoComplete: "current-password",
  required: true,
};

const CODE = {
  label: "Código do celular",
  name: "code",
  inputMode: "numeric" as const,
  autoComplete: "one-time-code",
  placeholder: "000000",
  required: true,
};

// O segredo em grupos de 4 letras, mais fácil de digitar
const secretOf = (uri: string) =>
  (new URL(uri).searchParams.get("secret") ?? "").replace(/.{4}(?=.)/g, "$& ");

const fieldsOf = (error: Error | null) => (error instanceof FormError ? error.fields : {});

function Form({
  onSend,
  error,
  children,
}: {
  onSend: (read: (name: string) => string) => void;
  error: Error | null;
  children: ReactNode;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onSend((name) => String(data.get(name) ?? ""));
  }

  return (
    <form className="form" method="post" onSubmit={submit}>
      {children}
      {error && Object.keys(fieldsOf(error)).length === 0 && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
    </form>
  );
}

function BackupCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const [copied, setCopied] = useState("");

  async function copy() {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setCopied("Copiados. Cole em um lugar seguro.");
    } catch {
      setCopied("Não deu para copiar. Anote os códigos à mão.");
    }
  }

  return (
    <>
      <p role="status">
        <strong>Pronto, o código está ativo!</strong> Guarde agora estes códigos reserva: eles não
        aparecem de novo. Se ficar sem o celular, cada um deles serve para entrar uma vez.
      </p>
      <ul className="backup-codes">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="actions">
        <button type="button" className="btn btn--primary" onClick={copy}>
          Copiar os códigos
        </button>
        <button type="button" className="btn" onClick={onDone}>
          Já guardei
        </button>
      </div>
      <p role="status">{copied}</p>
    </>
  );
}

export default function TwoFactor({ active }: { active: boolean }) {
  // gcTime 0: o segredo e os códigos não ficam na memória depois que a tela fecha
  const setUp = useMutation({ mutationFn: setUpTwoFactor, gcTime: 0 });
  const activate = useActivateTwoFactor();
  const remove = useRemoveTwoFactor();
  const [changing, setChanging] = useState(false);

  function content() {
    if (active && setUp.data) {
      return <BackupCodes codes={setUp.data.backupCodes} onDone={setUp.reset} />;
    }
    if (active && !changing) {
      return (
        <>
          <p>
            <strong>Ativo.</strong> Para entrar, além da senha, você digita o código que aparece no
            celular.
          </p>
          <button type="button" className="btn" onClick={() => setChanging(true)}>
            Trocar de celular
          </button>
        </>
      );
    }
    if (active) {
      const fields = fieldsOf(remove.error);
      return (
        <Form
          key="remove"
          error={remove.error}
          onSend={(read) =>
            remove.mutate(
              { password: read("password"), code: read("code") },
              { onSuccess: () => setChanging(false) },
            )
          }
        >
          <p>
            Confirme que é você. Depois, aparece um QR Code novo para o outro celular. Sem o
            aparelho antigo, use um código reserva.
          </p>
          <Field {...PASSWORD} error={fields.password} />
          <Field
            {...CODE}
            label="Código do celular ou reserva"
            inputMode="text"
            error={fields.code}
          />
          <SubmitButton pending={remove.isPending} label="Continuar" waiting="Conferindo…" />
          <button type="button" className="access__link" onClick={() => setChanging(false)}>
            Deixar como está
          </button>
        </Form>
      );
    }
    if (setUp.data) {
      return (
        <Form
          key="activate"
          error={activate.error}
          onSend={(read) => activate.mutate(read("code"))}
        >
          <ol className="two-factor__steps">
            <li>
              No celular, abra um aplicativo autenticador, como o Google Authenticator, e leia este
              QR Code.
            </li>
            <li>Digite os 6 números que ele mostrar.</li>
          </ol>
          <QrCode text={setUp.data.uri} label="QR Code para o aplicativo autenticador" />
          <details className="form__rules">
            <summary>Não consigo ler o QR Code</summary>
            <p>Digite esta chave no aplicativo:</p>
            <p className="two-factor__key">{secretOf(setUp.data.uri)}</p>
          </details>
          <Field {...CODE} maxLength={7} error={fieldsOf(activate.error).code} />
          <SubmitButton pending={activate.isPending} label="Ativar" waiting="Conferindo…" />
        </Form>
      );
    }
    return (
      <Form key="setup" error={setUp.error} onSend={(read) => setUp.mutate(read("password"))}>
        <p>
          Esta conta vê os dados de todos os clientes. Por isso, além da senha, ela pede um código
          que só aparece no seu celular. Sem ele ativo, o sistema da agência não abre.
        </p>
        <Field {...PASSWORD} error={fieldsOf(setUp.error).password} />
        <SubmitButton pending={setUp.isPending} label="Começar" waiting="Preparando…" />
      </Form>
    );
  }

  return (
    <section className="two-factor" aria-labelledby="two-factor-title">
      <h2 id="two-factor-title">Código do celular</h2>
      {content()}
    </section>
  );
}
