/*
 * MOLDURA DE QUEM ENTROU: o sistema ocupa a tela toda, com menu próprio.
 * As páginas daqui só aparecem depois que o servidor diz quem é a pessoa. Isso é conforto:
 * quem protege os dados é o servidor, em cada pedido.
 */
import LoadError, { ErrorCode } from "../components/agency/LoadError";
import { Navigate, Outlet, ScrollRestoration, useLocation } from "react-router";
import DemoButtons from "../components/agency/DemoButtons";
import { LineIcon, type IconName } from "../components/agency/icons";
import { LogoMark } from "../components/agency/Logo";
import SiteLink from "../components/agency/SiteLink";
import { LINKS } from "../content/links";
import { useMe, useSignOut } from "../hooks/session";
import type { AccountContext } from "../hooks/useAccount";
import { formatDemoEnd } from "../lib/format";
import type { Person } from "../services/types";
import "../styles/agency.css";
import "../styles/access.css";
import "../styles/system.css";

export { handle, links } from "./AgencyLayout";

type MenuItem = { to: string; label: string; icon: IconName };

const HOME: MenuItem = { to: LINKS.account, label: "Início", icon: "home" };
const DETAILS: MenuItem = { to: LINKS.details, label: "Conta", icon: "person" };
const TEAM = [HOME, DETAILS];
const MENUS: Record<Person["role"], MenuItem[]> = {
  customer: [
    HOME,
    { to: LINKS.trips, label: "Viagens", icon: "trips" },
    { to: LINKS.tours, label: "Reservar", icon: "book" },
    { to: LINKS.messages, label: "Mensagens", icon: "mail" },
    DETAILS,
  ],
  guide: TEAM,
  owner: TEAM,
};

function Rail({ me, signOut }: AccountContext) {
  const pathname = useLocation().pathname.replace(/(.)\/$/, "$1");
  // A página de uma viagem faz parte de Viagens
  const current = pathname === LINKS.trip("").split("?")[0] ? LINKS.trips : pathname;

  return (
    <div className="system__rail">
      <SiteLink to={LINKS.home} className="system__brand" aria-label="Trilha Celeste, ir ao site">
        <LogoMark />
        <span>Trilha Celeste</span>
      </SiteLink>
      <nav className="system__menu" aria-label="Sua conta">
        {MENUS[me.role].map(({ to, label, icon }) => (
          <SiteLink key={to} to={to} aria-current={to === current ? "page" : undefined}>
            <LineIcon name={icon} />
            {label}
          </SiteLink>
        ))}
      </nav>
      <div className="system__foot">
        <SiteLink to={LINKS.home}>
          <LineIcon name="site" />
          Site
        </SiteLink>
        <button type="button" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
          <LineIcon name="signOut" />
          {signOut.isPending ? "Saindo…" : "Sair"}
        </button>
      </div>
    </div>
  );
}

function System({ me, signOut }: AccountContext) {
  return (
    <>
      <Rail me={me} signOut={signOut} />
      <div className="system__main">
        {me.demoUntil && (
          <aside className="system__demo" aria-label="Demonstração">
            <p>
              <strong>Você está em uma demonstração.</strong> Só você vê esta cópia, e ela se apaga{" "}
              {formatDemoEnd(me.demoUntil)}.
            </p>
            <DemoButtons current={me.role} />
          </aside>
        )}
        {signOut.isError && (
          <p className="system__error form__error" role="alert">
            Não deu para sair agora. Você continua conectado neste navegador. Tente de novo.
            <ErrorCode error={signOut.error} />
          </p>
        )}
        <main id="conteudo" tabIndex={-1}>
          <Outlet context={{ me, signOut } satisfies AccountContext} />
        </main>
      </div>
    </>
  );
}

export default function AccountLayout() {
  const { data: me, error, isError, isFetching, refetch } = useMe({ always: true });
  const signOut = useSignOut();
  // Quem acabou de sair volta ao site. Quem chegou sem login vai entrar
  if (me === null) return <Navigate to={signOut.isIdle ? LINKS.signIn : LINKS.home} replace />;

  return (
    <div className="trilha system">
      {me ? (
        <System me={me} signOut={signOut} />
      ) : (
        <main className="system__wait">
          <LogoMark />
          {isError && !isFetching ? (
            <div role="alert">
              <LoadError
                message="Não conseguimos abrir a sua conta agora."
                error={error}
                onRetry={() => refetch()}
              />
            </div>
          ) : (
            <p role="status">Abrindo a sua conta…</p>
          )}
        </main>
      )}
      <ScrollRestoration />
    </div>
  );
}
