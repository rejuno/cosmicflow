import { COMMON } from "../../content/texts/common";
import { useLinks, useTexts } from "../../hooks/useSite";
import { HAS_DEMO } from "../../lib/options";
import { LogoMark } from "./Logo";
import SiteLink from "./SiteLink";

export default function Footer() {
  const links = useLinks();
  const t = useTexts(COMMON).footer;
  const columns = [
    {
      title: t.tours,
      items: [
        { to: links.tours, label: t.allTours },
        { to: links.explore, label: t.explore },
        { to: links.forecast, label: t.forecast },
      ],
    },
    {
      title: t.agency,
      items: [
        { to: links.about, label: t.about },
        { to: links.questions, label: t.questions },
        { to: links.contact, label: t.contact },
        { to: links.privacy, label: t.privacy },
        { to: links.backstage, label: t.backstage },
      ],
    },
    {
      title: t.account,
      items: [
        { to: links.account, label: t.customer },
        ...(HAS_DEMO ? [{ to: links.signIn, label: t.demo }] : []),
      ],
    },
  ];

  return (
    <footer className="footer">
      <div className="wrap footer__columns">
        <div className="grid content-start gap-2.5">
          <SiteLink to={links.home} className="logo">
            <LogoMark />
            Trilha Celeste
          </SiteLink>
          <p>{t.motto}</p>
        </div>
        {columns.map(({ title, items }) => (
          <div key={title}>
            <h2>{title}</h2>
            <ul>
              {items.map(({ to, label }) => (
                <li key={label}>
                  <SiteLink to={to}>{label}</SiteLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="wrap footer__end">
        <span>{t.fictional}</span>
        <span>{t.payment}</span>
      </div>
    </footer>
  );
}
