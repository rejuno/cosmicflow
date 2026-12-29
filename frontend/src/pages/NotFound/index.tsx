// PÁGINA 404: endereço que não existe. Fica dentro da moldura, com o cabeçalho e o céu
import Emphasis from "../../components/agency/Emphasis";
import SiteLink from "../../components/agency/SiteLink";
import { NOT_FOUND } from "../../content/texts/notFound";
import { useLinks, useTexts } from "../../hooks/useSite";
import { languageOf } from "../../lib/language";
import { agencyMeta } from "../../lib/meta";
import "./not-found.css";

export const meta = ({ location: { pathname } }: { location: { pathname: string } }) =>
  agencyMeta({ ...NOT_FOUND[languageOf(pathname)].meta, image: "via-lactea", pathname });

export default function NotFound() {
  const t = useTexts(NOT_FOUND);
  const links = useLinks();
  return (
    <section className="wrap not-found">
      <h1 className="giant-title">
        <Emphasis text={t.title} />
      </h1>
      <p>{t.message}</p>
      <div className="actions">
        <SiteLink to={links.home} className="btn btn--primary">
          {t.back}
        </SiteLink>
        <SiteLink to={links.tours} className="btn">
          {t.tours}
        </SiteLink>
      </div>
    </section>
  );
}
