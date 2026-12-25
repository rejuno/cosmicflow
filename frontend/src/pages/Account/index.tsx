/*
 * O INÍCIO DE QUEM ENTROU. O cliente vê as viagens; a dona e o guia ganham as telas deles
 * nas próximas melhorias.
 */
import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { photoUrl } from "../../content/photos";
import { useAccount } from "../../hooks/useAccount";
import { agencyMeta } from "../../lib/meta";
import CustomerHome from "./CustomerHome";
import "./account.css";

export const meta = () =>
  agencyMeta({
    title: "Minha conta · Trilha Celeste",
    description: "Suas noites reservadas na Chapada dos Veadeiros.",
    image: "ceu-parque",
  });

const NEXT = {
  guide: "As suas noites e os grupos vão aparecer aqui.",
  owner: "A agenda, as reservas e a equipe vão aparecer aqui.",
};

export default function Account() {
  const { me } = useAccount();
  if (me.role === "customer") return <CustomerHome me={me} />;

  const needsCode = me.role === "owner" && !me.demoUntil && !me.twoFactor;
  return (
    <div className="screen screen--banner">
      <Photo src={photoUrl("ceu-parque")} alt="" className="screen__banner" />
      <div className="screen__side">
        <header className="screen__title">
          <h1>Olá, {me.name.split(" ")[0]}</h1>
          <p>{NEXT[me.role]}</p>
        </header>
        {needsCode && (
          <section className="card">
            <h2>Falta o código do celular</h2>
            <p>Sem ele, o sistema da agência não abre para você.</p>
            <SiteLink to={LINKS.details} className="btn btn--primary">
              Ativar o código
            </SiteLink>
          </section>
        )}
      </div>
    </div>
  );
}
