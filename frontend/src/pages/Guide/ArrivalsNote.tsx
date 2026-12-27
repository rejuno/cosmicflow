// O AVISO DAS CHEGADAS GUARDADAS, em qualquer tela do guia. É aqui que elas são enviadas
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { useSendArrivals } from "../../hooks/arrivals";
import { plural } from "../../lib/format";
import type { Person } from "../../services/types";

export default function ArrivalsNote({ me }: { me: Person }) {
  const { count, problem } = useSendArrivals(me);
  return (
    <div role="status">
      {count > 0 && problem && (
        <p className="arrivals-note">
          <b>{plural(count, "marca guardada", "marcas guardadas")} neste celular.</b>{" "}
          {problem === "signed_out" ? (
            <>
              A sua entrada venceu.{" "}
              <SiteLink to={LINKS.signIn} className="link">
                Entre de novo
              </SiteLink>{" "}
              para enviar.
            </>
          ) : (
            "Sem sinal agora: enviamos sozinhos quando a internet voltar."
          )}
        </p>
      )}
    </div>
  );
}
