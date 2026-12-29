/* SOBRE A AGÊNCIA: a história, os cuidados de cada noite, os guias, as perguntas e o contato. */
import { useEffect, useRef } from "react";
import Emphasis, { RisingTitle } from "../../components/agency/Emphasis";
import Footer from "../../components/agency/Footer";
import Photo from "../../components/agency/Photo";
import Ridges from "../../components/agency/Ridges";
import SiteLink from "../../components/agency/SiteLink";
import { findPhoto, photoUrl } from "../../content/photos";
import { ABOUT } from "../../content/texts/about";
import { COMMON } from "../../content/texts/common";
import { useLinks, useSiteLanguage } from "../../hooks/useSite";
import { languageOf } from "../../lib/language";
import { agencyMeta } from "../../lib/meta";
import { HAS_DEMO } from "../../lib/options";
import { startReveal } from "../../scenes/reveal";
import Guides from "./Guides";
import Numbers from "./Numbers";
import Story from "./Story";
import "./about.css";

export const meta = ({ location: { pathname } }: { location: { pathname: string } }) =>
  agencyMeta({
    ...ABOUT[languageOf(pathname)].meta,
    image: "grupo-estrelas",
    pathname,
  });

// Na ordem de care.items
const ICONS = [
  "m12 4 2.3 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.8 2.7 1.1-5.4-4-3.7 5.4-.6Z",
  "m4 12.5 11.5-6 2.2 4.2-11.5 6ZM15.5 6.500l2.6-1.3 2.2 4.2-2.6 1.300M11.5 13.5 8.5 20M11.5 13.5 15 20",
  "M8.5 6.300a2.7 2.7 0 1 1 0 5.4 2.7 2.7 0 0 1 0-5.400ZM16 7.800a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.400ZM3.5 18.500c.3-3 2.3-4.7 5-4.700s4.7 1.7 5 4.700M15 14.200c2.8-.5 5 1 5.5 4.3",
  "M5 6h14v14H5zM5 10.500h14M9 3.500v4M15 3.500v4M9.5 15.300l1.8 1.7 3.4-3.5",
  "M4 7.500h16v10H4zM12 10.100a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.800ZM7 10.200v.01M17 14.800v.01",
  "M12 4a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM6 11.5 12 13l6-1.500M12 13v3.500M12 16.5 9 21M12 16.5 15 21",
];

export default function About() {
  const language = useSiteLanguage();
  const t = ABOUT[language];
  const links = useLinks();
  const page = useRef<HTMLDivElement>(null);
  useEffect(() => startReveal(page.current!), []);
  const quotePhoto = findPhoto("silhuetas", language);

  return (
    <>
      <div ref={page} className="about">
        <section className="about-hero">
          <div className="about-text">
            <h1 className="giant-title">
              <RisingTitle text={t.hero.title} />
            </h1>
            <p>{t.hero.text}</p>
          </div>
          <Ridges />
        </section>

        <Story />

        <section className="about-quote">
          <Photo
            src={photoUrl(quotePhoto.file)}
            alt={quotePhoto.alt}
            width={quotePhoto.width}
            height={quotePhoto.height}
            loading="lazy"
          />
          <div className="about-text">
            <h2 className="giant-title">
              <Emphasis text={t.quote} />
            </h2>
          </div>
          <p className="about-credit">
            {COMMON[language].photoBy} {quotePhoto.credit}
          </p>
        </section>

        <section className="about-care">
          <div className="wrap">
            <h2 className="section-title">
              <Emphasis text={t.care.title} />
            </h2>
            <ul className="about-list" data-reveal-group>
              {t.care.items.map(({ title, text }, i) => (
                <li key={title}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={ICONS[i]} />
                  </svg>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
            <Numbers />
          </div>
        </section>

        <Guides />

        <section id="perguntas" className="about-questions">
          <div className="wrap about-pair">
            <h2 className="section-title">
              <Emphasis text={t.questions.title} />
            </h2>
            <div>
              {t.questions.items.map(({ title, text }) => (
                <details key={title}>
                  <summary>{title}</summary>
                  <p>{text}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="contato" className="about-contact">
          <div className="wrap about-pair">
            <div>
              <h2 className="giant-title">
                <Emphasis text={t.contact.title} />
              </h2>
              <p>
                {t.contact.place}
                <br />
                contato@trilhaceleste.example
              </p>
            </div>
            <div className="about-contact__note">
              <p>{t.contact.honest}</p>
              <div className="actions">
                <SiteLink to={links.code} className="btn btn--primary">
                  {t.contact.code}
                </SiteLink>
                {HAS_DEMO && (
                  <SiteLink to={links.signIn} className="btn">
                    {t.contact.demo}
                  </SiteLink>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
      <Footer />
    </>
  );
}
