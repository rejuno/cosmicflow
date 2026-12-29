// A CONTA: quem entrou, sair e, para a dona, o código do celular
import { useState } from "react";
import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { photoUrl } from "../../content/photos";
import { useAccount } from "../../hooks/useAccount";
import { agencyMeta } from "../../lib/meta";
import EmailConfirmation from "./EmailConfirmation";
import OwnData from "./OwnData";
import ProfileForm from "./ProfileForm";
import TwoFactor from "./TwoFactor";
import "./account.css";

export const meta = () =>
  agencyMeta({
    title: "Meus dados · Trilha Celeste",
    description: "Os dados da sua conta na Trilha Celeste.",
    image: "ceu-parque",
  });

// Um link comum, e não SiteLink: recarregar a página esquece tudo o que estava aberto da conta
function Erased() {
  return (
    <div className="screen erased">
      <div className="screen__side">
        <header className="screen__title" role="status">
          <h1>Sua conta foi apagada</h1>
          <p>Foi bom ver o céu com você. Se quiser voltar, é só criar outra conta.</p>
        </header>
        <div className="actions">
          <a href={LINKS.home} className="btn btn--primary">
            Voltar ao site
          </a>
        </div>
      </div>
    </div>
  );
}

export default function Details() {
  const { me, signOut } = useAccount();
  const [erased, setErased] = useState(false);
  if (erased) return <Erased />;
  return (
    <div className="screen screen--banner">
      <Photo src={photoUrl("ceu-parque")} alt="" className="screen__banner" />
      <div className="screen__side">
        <header className="screen__title">
          <h1>Meus dados</h1>
          <p>A conta que está aberta neste navegador.</p>
        </header>
        <div className={me.role === "customer" ? "details-columns" : undefined}>
          {me.role === "customer" && <ProfileForm me={me} />}
          <div className="details-stack">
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
            <OwnData me={me} onErased={() => setErased(true)} />
            {me.role === "owner" && !me.demoUntil && <TwoFactor active={me.twoFactor} />}
          </div>
        </div>
      </div>
    </div>
  );
}
