/*
 * RESPONDER À REMARCAÇÃO pelo link do e-mail, sem entrar na conta.
 * Abrir a página só mostra a proposta. A resposta é sempre um clique: alguns programas de e-mail
 * abrem os links sozinhos, para procurar vírus.
 */
import AnswerOffer from "../../components/agency/AnswerOffer";
import LoadError from "../../components/agency/LoadError";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { useAnswerLink, useLinkQuery } from "../../hooks/reschedule";
import { useLinkCode } from "../../hooks/useLinkCode";
import { agencyMeta } from "../../lib/meta";
import { ApiError } from "../../services/api";

export const meta = () =>
  agencyMeta({
    title: "Sua nova data · Trilha Celeste",
    description: "Confirme a nova data do seu passeio, escolha outra ou cancele.",
    image: "ceu-parque",
  });

export default function Reschedule() {
  const code = useLinkCode();
  const { data: offer, error, refetch } = useLinkQuery(code);
  const { mutate, isPending, isSuccess, variables, error: refused } = useAnswerLink(code ?? "");

  if (isSuccess) {
    const cancelled = variables.answer === "cancel";
    return (
      <div className="access__panel" role="status">
        <h1>{cancelled ? "Reserva cancelada" : "Nova data confirmada"}</h1>
        <p>
          {cancelled
            ? "Nada foi cobrado. Quando quiser, a gente marca outra noite."
            : "Até lá! O pagamento é no dia, com o guia. Os detalhes estão na sua conta."}
        </p>
        <SiteLink to={cancelled ? LINKS.tours : LINKS.account} className="btn btn--primary">
          {cancelled ? "Ver outros passeios" : "Ir para a minha conta"}
        </SiteLink>
      </div>
    );
  }

  // Usado, trocado por outro, vencido ou incompleto: o servidor diz qual
  const dead = [refused, error].find(
    (problem): problem is ApiError =>
      problem instanceof ApiError && [400, 404, 410].includes(problem.status),
  );
  if (code === "" || dead) {
    return (
      <div className="access__panel" role="alert">
        <h1>Este link não vale mais</h1>
        <p>{dead?.message ?? "Ele está incompleto. Abra de novo o que chegou no seu e-mail."}</p>
        <SiteLink to={LINKS.account} className="btn btn--primary">
          Ir para a minha conta
        </SiteLink>
      </div>
    );
  }

  return (
    <div className="access__panel">
      <h1>{offer ? offer.tour.name : "Sua nova data"}</h1>
      {offer ? (
        <AnswerOffer offer={offer} pending={isPending} error={refused} onAnswer={mutate} />
      ) : error ? (
        <div role="alert">
          <LoadError
            message="Não conseguimos abrir as novas datas agora."
            error={error}
            onRetry={() => refetch()}
          />
        </div>
      ) : (
        <p role="status">Buscando as datas…</p>
      )}
    </div>
  );
}
