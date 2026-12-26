/*
 * CONFIRMAR O E-MAIL, pelo link que chegou nele. Precisa de um clique: alguns programas de e-mail
 * abrem os links sozinhos, para procurar vírus, e gastariam o código.
 */
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { useConfirmEmail } from "../../hooks/session";
import { useLinkCode } from "../../hooks/useLinkCode";
import { agencyMeta } from "../../lib/meta";
import { ApiError } from "../../services/api";

export const meta = () =>
  agencyMeta({
    title: "Confirme o seu e-mail · Trilha Celeste",
    description: "Confirme que este e-mail é seu.",
    image: "ceu-parque",
  });

export default function ConfirmEmail() {
  const code = useLinkCode();
  const { mutate, isPending, isSuccess, error } = useConfirmEmail();

  if (isSuccess) {
    return (
      <div className="access__panel" role="status">
        <h1>E-mail confirmado</h1>
        <p>Tudo certo com a sua conta.</p>
        <SiteLink to={LINKS.account} className="btn btn--primary">
          Ir para a minha conta
        </SiteLink>
      </div>
    );
  }
  if (code === "" || (error instanceof ApiError && error.status === 400)) {
    return (
      <div className="access__panel" role="alert">
        <h1>Este link não vale mais</h1>
        <p>Ele vale por 24 horas e só funciona uma vez. Peça outro em Conta, no menu.</p>
        <SiteLink to={LINKS.details} className="btn btn--primary">
          Ir para Conta
        </SiteLink>
      </div>
    );
  }
  return (
    <div className="access__panel">
      <h1>Este e-mail é seu?</h1>
      <p>Confirme para a gente saber que as mensagens chegam na pessoa certa.</p>
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
      <button
        type="button"
        className="btn btn--primary"
        disabled={isPending || code === null}
        onClick={() => mutate(code ?? "")}
      >
        {isPending ? "Confirmando…" : "Confirmar meu e-mail"}
      </button>
    </div>
  );
}
