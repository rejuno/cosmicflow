// RETIRAR O ACESSO DE UM GUIA. Com noites marcadas, primeiro é preciso trocar quem vai guiar
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { useChangeAccess } from "../../hooks/agenda";
import { plural } from "../../lib/format";
import type { Person, TeamMember } from "../../services/types";
import OfficeDialog from "./OfficeDialog";

type Props = { me: Person; guide: TeamMember; onClose: () => void; onSaved: () => void };

export default function RemoveAccess({ me, guide, onClose, onSaved }: Props) {
  const { mutate, isPending, error } = useChangeAccess(me);
  const busy = guide.nextNights > 0;

  return (
    <OfficeDialog
      title={busy ? "Troque o guia antes" : `Retirar o acesso de ${guide.name}?`}
      onClose={onClose}
    >
      <p>
        {busy
          ? `${guide.name} ainda guia ${plural(guide.nextNights, "noite", "noites")}. Escolha outra pessoa em cada uma, para nenhum grupo ficar sem guia.`
          : "A pessoa sai do sistema na hora, em todos os aparelhos. As noites que ela já guiou continuam no histórico, e você pode devolver o acesso depois."}
      </p>
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
      <div className="form__buttons">
        <button type="button" className="btn" onClick={onClose}>
          Voltar
        </button>
        {busy ? (
          <SiteLink to={`${LINKS.agenda}?guia=${guide.id}&modo=lista`} className="btn btn--primary">
            Ver as noites
          </SiteLink>
        ) : (
          <button
            type="button"
            className="btn btn--primary"
            disabled={isPending}
            onClick={() => mutate({ id: guide.id, active: false }, { onSuccess: onSaved })}
          >
            {isPending ? "Retirando…" : "Retirar acesso"}
          </button>
        )}
      </div>
    </OfficeDialog>
  );
}
