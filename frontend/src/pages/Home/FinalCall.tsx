import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";

const CONTACTS = [
  {
    label: "Código do projeto no GitHub",
    to: LINKS.code,
    icon: "m8 8-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12",
  },
  { label: "Contato", to: LINKS.contact, icon: "M3 5h18v14H3zM3 7l9 6 9-6" },
];

export default function FinalCall() {
  return (
    <section className="final" aria-label="Marque uma data">
      <div className="wrap final__center">
        <h2 className="final__title">
          Marque uma data e <em>venha ver de perto</em>
        </h2>
        <SiteLink to={LINKS.tours} className="btn btn--primary final__button">
          Marcar uma data
        </SiteLink>
      </div>
      <div className="final__foot">
        <p className="text-sm">
          Desenvolvido por Renata
          <br />
          <span className="muted">
            Trilha Celeste é uma agência fictícia, criada para portfólio
          </span>
        </p>
        <div className="socials">
          {CONTACTS.map(({ label, to, icon }) => (
            <SiteLink key={label} to={to} className="social" aria-label={label}>
              <svg
                viewBox="0 0 24 24"
                width="20"
                height="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={icon} />
              </svg>
            </SiteLink>
          ))}
        </div>
      </div>
    </section>
  );
}
