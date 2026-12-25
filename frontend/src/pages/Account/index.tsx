/*
 * MINHA CONTA: por enquanto, só quem entrou, o botão de sair e, para a dona, o código do celular.
 * As reservas chegam aqui na área do cliente. A página pronta não sabe quem é a pessoa:
 * o nome aparece depois que o servidor responde.
 */
import { Navigate } from "react-router";
import DemoButtons from "../../components/agency/DemoButtons";
import Footer from "../../components/agency/Footer";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { useMe, useSignOut } from "../../hooks/session";
import { formatDemoEnd } from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import type { Person } from "../../services/types";
import TwoFactor from "./TwoFactor";
import "../../styles/access.css";
import "./account.css";

export const meta = () =>
  agencyMeta({
    title: "Minha conta · Trilha Celeste",
    description: "Suas noites reservadas na Chapada dos Veadeiros.",
    image: "ceu-parque",
  });

const NEXT: Record<Person["role"], string> = {
  customer: "Suas reservas vão aparecer aqui assim que a reserva pelo site estiver pronta.",
  guide: "As suas noites e os grupos vão aparecer aqui.",
  owner: "A agenda, as reservas e a equipe vão aparecer aqui.",
};

type SignOut = ReturnType<typeof useSignOut>;

function Welcome({ me, signOut }: { me: Person; signOut: SignOut }) {
  const { mutate, isPending, isError } = signOut;

  return (
    <>
      {me.demoUntil && (
        <aside className="demo account__demo" aria-label="Demonstração">
          <p>
            <strong>Você está em uma demonstração.</strong> Pode mexer à vontade: só você vê esta
            cópia, e ela se apaga {formatDemoEnd(me.demoUntil)}.
          </p>
          <DemoButtons current={me.role} />
        </aside>
      )}
      <h1 className="section-title">
        Olá, <em>{me.name.split(" ")[0]}</em>
      </h1>
      <p>{NEXT[me.role]}</p>
      <dl className="account__facts">
        <div>
          <dt>Nome</dt>
          <dd>{me.name}</dd>
        </div>
        <div>
          <dt>E-mail</dt>
          <dd>{me.email}</dd>
        </div>
      </dl>
      <div className="actions">
        <SiteLink to={LINKS.tours} className="btn btn--primary">
          Ver os passeios
        </SiteLink>
        <button type="button" className="btn" disabled={isPending} onClick={() => mutate()}>
          {isPending ? "Saindo…" : "Sair"}
        </button>
      </div>
      {isError && (
        <p className="form__error" role="alert">
          Não deu para sair agora. Você continua conectado neste navegador. Tente de novo.
        </p>
      )}
      {me.role === "owner" && !me.demoUntil && <TwoFactor active={me.twoFactor} />}
    </>
  );
}

export default function Account() {
  const { data: me, isError, refetch } = useMe({ always: true });
  const signOut = useSignOut();
  // Quem acabou de sair volta ao início. Quem chegou sem login vai entrar
  if (me === null) return <Navigate to={signOut.isIdle ? LINKS.signIn : LINKS.home} replace />;

  return (
    <>
      <section className="account wrap">
        {me && <Welcome me={me} signOut={signOut} />}
        {!me && !isError && <p role="status">Abrindo a sua conta…</p>}
        {!me && isError && (
          <div role="alert">
            <p>Não conseguimos abrir a sua conta agora.</p>
            <button type="button" className="btn" onClick={() => refetch()}>
              Tentar de novo
            </button>
          </div>
        )}
      </section>
      <Footer />
    </>
  );
}
