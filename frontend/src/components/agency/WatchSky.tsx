/*
 * "AVISE SE O CÉU MELHORAR": só existe em noite de céu fechado. Quem ainda não entrou vai entrar
 * antes, e volta para a mesma noite. Quem confere a nota é o servidor.
 */
import { useMe } from "../../hooks/session";
import { useWatch, useWatchesQuery } from "../../hooks/sky";
import { formatLongDate } from "../../lib/format";
import type { NightSky } from "../../services/types";
import { CheckIcon, LineIcon } from "./icons";
import SiteLink from "./SiteLink";

type Props = { night: { id: string; date: string }; sky: NightSky; signIn?: string };

export default function WatchSky({ night, sky, signIn }: Props) {
  const { data: me } = useMe();
  const { data: watches } = useWatchesQuery(me);
  const { mutate, isPending, error } = useWatch(me);
  if (sky.status !== "available" || sky.level !== "poor") return null;
  if (!me) {
    return signIn ? (
      <p className="watch">
        <SiteLink to={signIn} className="link">
          Entre na sua conta
        </SiteLink>{" "}
        para receber um aviso se o céu melhorar.
      </p>
    ) : null;
  }
  if (me.role !== "customer" || !watches) return null;

  const watching = watches.data.some(({ id }) => id === night.id);
  const day = formatLongDate(night.date);
  return (
    <div className="watch">
      <p role="status">
        {watching && (
          <>
            <CheckIcon />
            {watches.emailed ? (
              <span>
                Avisaremos em <b>{me.email}</b> se melhorar.
              </span>
            ) : (
              <span>
                Se melhorar, o aviso chega em <b>Mensagens</b>.
              </span>
            )}
          </>
        )}
      </p>
      {/* O mesmo botão troca de texto: o foco de quem usa teclado não se perde */}
      <button
        type="button"
        className={watching ? "link" : "btn"}
        aria-disabled={isPending}
        onClick={() => !isPending && mutate({ id: night.id, on: !watching })}
      >
        {watching ? (
          "Não avisar mais"
        ) : (
          <>
            <LineIcon name="bell" />
            Avisar se melhorar
          </>
        )}
        <span className="sr-only">: céu de {day}</span>
      </button>
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
    </div>
  );
}
