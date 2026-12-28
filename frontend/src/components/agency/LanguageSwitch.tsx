// PT / EN: leva à mesma página no outro idioma. Some nas páginas que só existem em português
import { Link, useLocation } from "react-router";
import { inBothLanguages, languageOf } from "../../lib/language";

const NAMES = { pt: "português", en: "English" };

export default function LanguageSwitch() {
  const { pathname, search } = useLocation();
  const addresses = inBothLanguages(pathname);
  if (!addresses) return null;
  const current = languageOf(pathname);

  return (
    <nav className="languages" aria-label={current === "pt" ? "Idioma" : "Language"}>
      {(["pt", "en"] as const).map((language) => (
        <Link
          key={language}
          to={addresses[language] + search}
          lang={language === "pt" ? "pt-BR" : "en"}
          hrefLang={language === "pt" ? "pt-BR" : "en"}
          aria-current={language === current || undefined}
          preventScrollReset // a pessoa continua no mesmo ponto da página
        >
          {language.toUpperCase()}
          <span className="sr-only"> ({NAMES[language]})</span>
        </Link>
      ))}
    </nav>
  );
}
