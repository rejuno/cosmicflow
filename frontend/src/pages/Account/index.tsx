/*
 * O INÍCIO DE QUEM ENTROU. O cliente vê as viagens; a dona, a visão geral da agência.
 * O guia ganha a tela dele em uma próxima melhoria.
 */
import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { photoUrl } from "../../content/photos";
import { runsAgency } from "../../hooks/agenda";
import { useAccount } from "../../hooks/useAccount";
import { agencyMeta } from "../../lib/meta";
import Overview from "../Office/Overview";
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
  owner: "A agenda da agência abre depois de um passo.",
};

export default function Account() {
  const { me } = useAccount();
  if (me.role === "customer") return <CustomerHome me={me} />;

  if (runsAgency(me)) return <Overview me={me} />;

  return (
    <div className="screen screen--banner">
      <Photo src={photoUrl("ceu-parque")} alt="" className="screen__banner" />
      <div className="screen__side">
        <header className="screen__title">
          <h1>Olá, {me.name.split(" ")[0]}</h1>
          <p>{NEXT[me.role]}</p>
        </header>
        {me.role === "owner" && (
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
