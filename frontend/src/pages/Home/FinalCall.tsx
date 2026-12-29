import Emphasis from "../../components/agency/Emphasis";
import SiteLink from "../../components/agency/SiteLink";
import { COMMON } from "../../content/texts/common";
import { HOME } from "../../content/texts/home";
import { useLinks, useTexts } from "../../hooks/useSite";

export default function FinalCall() {
  const links = useLinks();
  const t = useTexts(HOME).final;
  const common = useTexts(COMMON);
  const contacts = [
    { label: t.code, to: links.code, icon: "m8 8-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12" },
    { label: t.contact, to: links.contact, icon: "M3 5h18v14H3zM3 7l9 6 9-6" },
  ];

  return (
    <section className="final" aria-label={t.label}>
      <div className="wrap final__center">
        <h2 className="final__title">
          <Emphasis text={t.title} />
        </h2>
        <SiteLink to={links.tours} className="btn btn--primary final__button">
          {common.pickDate}
        </SiteLink>
      </div>
      <div className="final__foot">
        <p className="text-sm">
          {t.made}
          <br />
          <span className="muted">{t.fictional}</span>
          <br />
          <SiteLink to={links.privacy} className="final__link">
            {common.footer.privacy}
          </SiteLink>
        </p>
        <div className="socials">
          {contacts.map(({ label, to, icon }) => (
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
