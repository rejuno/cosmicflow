/*
 * "AVISE SE O CÉU MELHORAR": só existe em noite de céu fechado. Quem ainda não entrou vai entrar
 * antes, e volta para a mesma noite. Quem confere a nota é o servidor.
 */
import { COMMON } from "../../content/texts/common";
import { useMe } from "../../hooks/session";
import { useWatch, useWatchesQuery } from "../../hooks/sky";
import { useFormat, useTexts } from "../../hooks/useSite";
import type { NightSky } from "../../services/types";
import { CheckIcon, LineIcon } from "./icons";
import SiteLink from "./SiteLink";

type Props = { night: { id: string; date: string }; sky: NightSky; signIn?: string };

export default function WatchSky({ night, sky, signIn }: Props) {
  const t = useTexts(COMMON).watch;
  const format = useFormat();
  const { data: me } = useMe();
  const { data: watches } = useWatchesQuery(me);
  const { mutate, isPending, error } = useWatch(me);
  if (sky.status !== "available" || sky.level !== "poor") return null;
  if (!me) {
    return signIn ? (
      <p className="watch">
        <SiteLink to={signIn} className="link">
          {t.signIn}
        </SiteLink>{" "}
        {t.signInWhy}
      </p>
    ) : null;
  }
  if (me.role !== "customer" || !watches) return null;

  const watching = watches.data.some(({ id }) => id === night.id);
  const day = format.longDate(night.date);
  return (
    <div className="watch">
      <p role="status">
        {watching && (
          <>
            <CheckIcon />
            {watches.emailed ? (
              <span>
                {t.byEmail[0]} <b>{me.email}</b> {t.byEmail[1]}
              </span>
            ) : (
              <span>
                {t.onScreen[0]} <b>{t.onScreen[1]}</b>.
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
          t.off
        ) : (
          <>
            <LineIcon name="bell" />
            {t.on}
          </>
        )}
        <span className="sr-only">{t.skyOf(day)}</span>
      </button>
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
    </div>
  );
}
