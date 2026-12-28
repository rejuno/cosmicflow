/*
 * MOLDURA DE QUEM ENTROU: o sistema ocupa a tela toda, com menu próprio.
 * As páginas daqui só aparecem depois que o servidor diz quem é a pessoa. Isso é conforto:
 * quem protege os dados é o servidor, em cada pedido.
 */
import { useEffect, useRef } from "react";
import LoadError, { ErrorCode } from "../components/agency/LoadError";
import { Navigate, Outlet, ScrollRestoration, useLocation } from "react-router";
import DemoButtons from "../components/agency/DemoButtons";
import Face from "../components/agency/Face";
import { LineIcon, type IconName } from "../components/agency/icons";
import { LogoMark } from "../components/agency/Logo";
import SiteLink from "../components/agency/SiteLink";
import { LINKS } from "../content/links";
import { runsAgency, useOverviewQuery } from "../hooks/agenda";
import { useMe, useSignOut } from "../hooks/session";
import { useRedLight } from "../hooks/redLight";
import type { AccountContext } from "../hooks/useAccount";
import { formatDemoEnd } from "../lib/format";
import ArrivalsNote from "../pages/Guide/ArrivalsNote";
import type { Person } from "../services/types";
import "../styles/agency.css";
import "../styles/access.css";
import "../styles/system.css";

export { handle, links } from "./AgencyLayout";

type MenuItem = { to: string; label: string; icon: IconName };

const HOME: MenuItem = { to: LINKS.account, label: "Início", icon: "home" };
const DETAILS: MenuItem = { to: LINKS.details, label: "Conta", icon: "person" };
const MENUS: Record<Person["role"], MenuItem[]> = {
  customer: [
    HOME,
    { to: LINKS.trips, label: "Viagens", icon: "trips" },
    { to: LINKS.tours, label: "Reservar", icon: "book" },
    { to: LINKS.messages, label: "Mensagens", icon: "mail" },
    DETAILS,
  ],
  guide: [
    HOME,
    { to: LINKS.nightsDone, label: "Feitas", icon: "clock" },
    { to: LINKS.daysOff, label: "Folgas", icon: "date" },
    DETAILS,
  ],
  owner: [HOME, DETAILS], // sem o código do celular. Com ele, vale o OFFICE
};

// O sistema da agência: só entra no menu a tela que já funciona
const OFFICE: { name: string; items: MenuItem[] }[] = [
  {
    name: "Operação",
    items: [
      { to: LINKS.account, label: "Visão geral", icon: "overview" },
      { to: LINKS.agenda, label: "Agenda", icon: "date" },
      { to: LINKS.bookings, label: "Reservas", icon: "trips" },
      { to: LINKS.sky, label: "Céu e alertas", icon: "cloud" },
      { to: LINKS.officeTours, label: "Passeios", icon: "star" },
    ],
  },
  {
    name: "Agência",
    items: [
      { to: LINKS.customers, label: "Clientes", icon: "heart" },
      { to: LINKS.team, label: "Equipe", icon: "people" },
      { to: LINKS.finance, label: "Financeiro", icon: "finance" },
    ],
  },
  {
    name: "Sistema",
    items: [
      { to: LINKS.activities, label: "Atividades", icon: "clock" },
      { to: LINKS.details, label: "Minha conta", icon: "person" },
    ],
  },
];

const useCurrentPath = () => useLocation().pathname.replace(/(.)\/$/, "$1");

function OfficeRail({ me, signOut }: AccountContext) {
  const pathname = useCurrentPath();
  // A página de uma noite faz parte da Agenda, e a ficha de um cliente, de Clientes
  const PARENTS: Record<string, string> = {
    [LINKS.night("").split("?")[0]!]: LINKS.agenda,
    [LINKS.customer("").split("?")[0]!]: LINKS.customers,
  };
  const current = PARENTS[pathname] ?? pathname;
  // No celular o menu rola para o lado: a tela aberta precisa aparecer nele
  const menu = useRef<HTMLElement>(null);
  useEffect(() => {
    const link = menu.current?.querySelector("[aria-current]");
    link?.scrollIntoView?.({ block: "nearest", inline: "center" });
  }, [current]);
  const overview = useOverviewQuery(me).data;
  const waiting = overview
    ? overview.decisions.length + overview.swaps.length + (overview.toCheck > 0 ? 1 : 0)
    : 0;

  return (
    <div className="system__rail">
      <SiteLink to={LINKS.home} className="system__brand">
        <LogoMark />
        <span>
          Trilha Celeste<small>Gestão da agência</small>
        </span>
        <em className="sr-only">, ir ao site</em>
      </SiteLink>
      <nav ref={menu} className="system__menu" aria-label="Sistema da agência">
        {OFFICE.map(({ name, items }) => (
          <div key={name}>
            <p>{name}</p>
            {items.map(({ to, label, icon }) => (
              <SiteLink key={to} to={to} aria-current={to === current ? "page" : undefined}>
                <LineIcon name={icon} />
                {label}{" "}
                {to === LINKS.account && waiting > 0 && (
                  <b>
                    {waiting} <span className="sr-only">esperando por você</span>
                  </b>
                )}
              </SiteLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="system__foot">
        <Face name={me.name} />
        <span>
          <b>{me.name}</b>
          <small>Dona</small>
        </span>
        <SiteLink to={LINKS.home} aria-label="Ver o site" title="Ver o site">
          <LineIcon name="site" />
        </SiteLink>
        <button
          type="button"
          aria-label="Sair"
          title="Sair"
          disabled={signOut.isPending}
          onClick={() => signOut.mutate()}
        >
          <LineIcon name="signOut" />
        </button>
      </div>
    </div>
  );
}

function Rail({ me, signOut }: AccountContext) {
  const pathname = useCurrentPath();
  // A página de uma viagem faz parte de Viagens, e a de uma noite, do início do guia
  const PARENTS: Record<string, string> = {
    [LINKS.trip("").split("?")[0]!]: LINKS.trips,
    [LINKS.night("").split("?")[0]!]: LINKS.account,
  };
  const current = PARENTS[pathname] ?? pathname;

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

// Deixa só o vermelho de cada cor. A janela fica por cima da página, e usa o filtro; o resto usa a
// camada de system.css, porque um filtro na moldura soltaria o menu fixo do lugar
const RedFilter = () => (
  <svg className="red-filter" aria-hidden="true">
    <filter id="red-light" colorInterpolationFilters="sRGB">
      <feColorMatrix values="0.6 0.3 0.1 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" />
    </filter>
  </svg>
);

function System({ me, signOut }: AccountContext) {
  return (
    <>
      {runsAgency(me) ? (
        <OfficeRail me={me} signOut={signOut} />
      ) : (
        <Rail me={me} signOut={signOut} />
      )}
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
        {me.role === "guide" && <ArrivalsNote me={me} />}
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
  const redLight = useRedLight().on && me?.role === "guide";
  // Quem acabou de sair volta ao site. Quem chegou sem login vai entrar
  if (me === null) return <Navigate to={signOut.isIdle ? LINKS.signIn : LINKS.home} replace />;

  return (
    <div
      className={`trilha system${me && runsAgency(me) ? " system--office" : ""}${redLight ? " system--red" : ""}`}
    >
      {redLight && <RedFilter />}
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
