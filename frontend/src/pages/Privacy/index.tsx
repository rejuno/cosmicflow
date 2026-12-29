/* PRIVACIDADE: o que guardamos, para quê, por quanto tempo, e como baixar ou apagar */
import type { ReactNode } from "react";
import Emphasis from "../../components/agency/Emphasis";
import Footer from "../../components/agency/Footer";
import SiteLink from "../../components/agency/SiteLink";
import { PRIVACY } from "../../content/texts/privacy";
import { useLinks, useTexts } from "../../hooks/useSite";
import { languageOf } from "../../lib/language";
import { agencyMeta } from "../../lib/meta";
import "./privacy.css";

export const meta = ({ location: { pathname } }: { location: { pathname: string } }) =>
  agencyMeta({ ...PRIVACY[languageOf(pathname)].meta, image: "ceu-parque", pathname });

const Part = ({ title, children }: { title: string; children: ReactNode }) => (
  <section>
    <h2>{title}</h2>
    <div>{children}</div>
  </section>
);

const Items = ({ items }: { items: { name: string; text: string }[] }) => (
  <dl>
    {items.map(({ name, text }) => (
      <div key={name}>
        <dt>{name}</dt>
        <dd>{text}</dd>
      </div>
    ))}
  </dl>
);

export default function Privacy() {
  const t = useTexts(PRIVACY);
  const links = useLinks();

  return (
    <>
      <div className="privacy">
        <article className="wrap">
          <header>
            <h1 className="giant-title">
              <Emphasis text={t.title} />
            </h1>
            <p>{t.intro}</p>
            <small>{t.updated}</small>
          </header>
          <Part title={t.fictional.title}>
            <p>{t.fictional.text}</p>
          </Part>
          <Part title={t.keep.title}>
            <Items items={t.keep.items} />
          </Part>
          <Part title={t.never.title}>
            <p>{t.never.text}</p>
          </Part>
          <Part title={t.who.title}>
            <Items items={t.who.items} />
          </Part>
          <Part title={t.cookies.title}>
            <p>{t.cookies.text}</p>
          </Part>
          <Part title={t.rights.title}>
            <p>{t.rights.text}</p>
            <ul>
              {t.rights.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <SiteLink to={links.details} className="btn btn--primary">
              {t.rights.signIn}
            </SiteLink>
            <p>
              {t.rights.other}{" "}
              <SiteLink to={links.maker} className="privacy__link">
                {t.rights.channel}
              </SiteLink>
              .
            </p>
          </Part>
        </article>
      </div>
      <Footer />
    </>
  );
}
