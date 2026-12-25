import { LINKS } from "../../content/links";
import { LogoMark } from "./Logo";
import SiteLink from "./SiteLink";

const COLUMNS = [
  {
    title: "Passeios",
    links: [
      { to: LINKS.tours, label: "Todos os passeios" },
      { to: LINKS.explore, label: "Explorar o céu" },
      { to: LINKS.forecast, label: "Previsão do céu" },
    ],
  },
  {
    title: "Agência",
    links: [
      { to: LINKS.about, label: "Sobre e guias" },
      { to: LINKS.questions, label: "Perguntas frequentes" },
      { to: LINKS.contact, label: "Contato" },
      { to: LINKS.backstage, label: "Como foi feito" },
    ],
  },
  {
    title: "Sua conta",
    links: [
      { to: LINKS.account, label: "Área do cliente" },
      { to: LINKS.office, label: "Sistema da agência" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap footer__columns">
        <div className="grid content-start gap-2.5">
          <SiteLink to={LINKS.home} className="logo">
            <LogoMark />
            Trilha Celeste
          </SiteLink>
          <p>O céu como destino.</p>
        </div>
        {COLUMNS.map(({ title, links }) => (
          <div key={title}>
            <h2>{title}</h2>
            <ul>
              {links.map(({ to, label }) => (
                <li key={label}>
                  <SiteLink to={to}>{label}</SiteLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="wrap footer__end">
        <span>Trilha Celeste, agência fictícia de um projeto de portfólio</span>
        <span>Pagamento no local · Cancelamento grátis até 48h antes</span>
      </div>
    </footer>
  );
}
