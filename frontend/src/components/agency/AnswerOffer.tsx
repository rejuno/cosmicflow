/*
 * A RESPOSTA A UMA REMARCAÇÃO: confirmar a noite que a agência guardou, escolher outra ou cancelar.
 * Serve para a página da viagem e para o link do e-mail. Quem confere tudo é o servidor.
 */
import { useState } from "react";
import type { FormEvent } from "react";
import {
  capitalize,
  formatHour,
  formatLongDate,
  formatPrice,
  plural,
  toBrasiliaDate,
} from "../../lib/format";
import { nightLabel, REASONS } from "../../lib/reschedule";
import type { Offer, OfferAnswer } from "../../services/types";
import SelectField from "./SelectField";
import "./answer-offer.css";

type Props = {
  offer: Offer;
  pending: boolean;
  error: Error | null;
  onAnswer: (answer: OfferAnswer) => void;
};

export default function AnswerOffer({ offer, pending, error, onAnswer }: Props) {
  const { from, night, answerBy, people, totalCents } = offer;
  // Confirmar a que já está guardada tem o próprio botão
  const nights = offer.nights.filter(({ id }) => id !== night?.id);
  const [picked, setPicked] = useState("");
  const [asking, setAsking] = useState(false);
  // Se a escolhida lotou, a lista nova não a tem: volta para a primeira
  const chosen = nights.find(({ id }) => id === picked)?.id ?? nights[0]?.id ?? "";

  function choose(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onAnswer({ answer: "choose", nightId: chosen });
  }

  return (
    <div className="offer">
      <p>
        A noite de {formatLongDate(from.date)} foi cancelada.
        {from.reason && ` ${REASONS[from.reason]}.`}
      </p>
      {night && (
        <div className="offer__night">
          <p>
            {people === 1 ? "Já guardamos sua vaga em" : `Já guardamos suas ${people} vagas em`}
          </p>
          <p>
            <b>
              {capitalize(formatLongDate(night.date))}, às {formatHour(night.startsAt)}
            </b>
          </p>
          <p>Com {night.guide.name}</p>
          <button
            type="button"
            className="btn btn--primary"
            disabled={pending}
            onClick={() => onAnswer({ answer: "accept" })}
          >
            Confirmar esta data
          </button>
        </div>
      )}
      {nights.length > 0 ? (
        <form className="offer__other" method="post" onSubmit={choose}>
          <SelectField
            name="nightId"
            label={night ? "Ou escolha outra noite" : "Escolha outra noite"}
            value={chosen}
            onSelect={setPicked}
          >
            {nights.map((option) => (
              <option key={option.id} value={option.id}>
                {nightLabel(option)}
              </option>
            ))}
          </SelectField>
          <button type="submit" className={night ? "btn" : "btn btn--primary"} disabled={pending}>
            Mudar para esta noite
          </button>
        </form>
      ) : (
        !night && <p>Nenhuma das próximas noites tem lugar para o seu grupo. Fale com a agência.</p>
      )}
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
      <p className="offer__note">
        {plural(people, "pessoa", "pessoas")}, {formatPrice(totalCents)}: o preço é o mesmo.
        Responda até {formatLongDate(toBrasiliaDate(answerBy))}, às {formatHour(answerBy)}.
      </p>
      {asking ? (
        <div>
          <p>
            <b>Cancelar esta reserva?</b> Nada é cobrado.
          </p>
          <div className="actions">
            <button
              type="button"
              className="btn btn--danger"
              disabled={pending}
              onClick={() => onAnswer({ answer: "cancel" })}
            >
              Sim, cancelar
            </button>
            {/* O foco vai para a saída segura: um Enter sem querer não cancela nada */}
            <button
              type="button"
              className="btn"
              ref={(button) => button?.focus()}
              disabled={pending}
              onClick={() => setAsking(false)}
            >
              Voltar
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="link" onClick={() => setAsking(true)}>
          Prefiro cancelar, sem custo
        </button>
      )}
    </div>
  );
}
