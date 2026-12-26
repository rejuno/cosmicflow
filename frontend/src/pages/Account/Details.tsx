// A CONTA: quem entrou, sair e, para a dona, o código do celular
import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { photoUrl } from "../../content/photos";
import { useAccount } from "../../hooks/useAccount";
import { agencyMeta } from "../../lib/meta";
import EmailConfirmation from "./EmailConfirmation";
import TwoFactor from "./TwoFactor";
import "./account.css";

export const meta = () =>
  agencyMeta({
    title: "Meus dados · Trilha Celeste",
    description: "Os dados da sua conta na Trilha Celeste.",
    image: "ceu-parque",
  });

export default function Details() {
  const { me, signOut } = useAccount();
  return (
    <div className="screen screen--banner">
      <Photo src={photoUrl("ceu-parque")} alt="" className="screen__banner" />
      <div className="screen__side">
        <header className="screen__title">
          <h1>Meus dados</h1>
          <p>A conta que está aberta neste navegador.</p>
        </header>
        <section className="card details-card" aria-label="Dados da conta">
          <dl className="rows">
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
            <SiteLink to={LINKS.home} className="btn">
              Voltar ao site
            </SiteLink>
            <button
              type="button"
              className="btn"
              disabled={signOut.isPending}
              onClick={() => signOut.mutate()}
            >
              {signOut.isPending ? "Saindo…" : "Sair da conta"}
            </button>
          </div>
        </section>
        {/* Na demonstração, a pessoa é inventada */}
        {me.emailConfirmed === false && !me.demoUntil && <EmailConfirmation email={me.email} />}
        {me.role === "owner" && !me.demoUntil && <TwoFactor active={me.twoFactor} />}
      </div>
    </div>
  );
}
