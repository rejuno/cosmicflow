// A AGÊNCIA MUDOU A NOITE desta viagem, e falta a resposta
import AnswerOffer from "../../components/agency/AnswerOffer";
import SiteLink from "../../components/agency/SiteLink";
import LoadError from "../../components/agency/LoadError";
import { LINKS } from "../../content/links";
import { useAnswerOffer, useOfferQuery } from "../../hooks/reschedule";
import { ApiError } from "../../services/api";
import type { Person } from "../../services/types";

export default function TripOffer({ me, id }: { me: Person; id: string }) {
  const { data: offer, error, refetch } = useOfferQuery(me, id);
  const { mutate, isPending, error: refused } = useAnswerOffer(me, id);
  const late = error instanceof ApiError && error.status === 410;

  return (
    <section className="card" aria-labelledby="offer-title">
      <h2 id="offer-title">{late ? "O prazo para responder acabou" : "Falta a sua resposta"}</h2>
      {late ? (
        <>
          <p>
            Ainda quer ir? Fale com a agência: ela abre outro prazo para você escolher a data. Para
            cancelar sem custo, use a parte Reserva, abaixo.
          </p>
          <SiteLink to={LINKS.contact} className="btn">
            Falar com a agência
          </SiteLink>
        </>
      ) : offer ? (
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
    </section>
  );
}
