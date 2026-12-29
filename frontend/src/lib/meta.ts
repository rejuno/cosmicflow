// O que o Google e as prévias de link leem de cada página da Trilha Celeste
import { inBothLanguages, languageOf, SITE } from "./language";

export const NOINDEX = { name: "robots", content: "noindex" };

type Page = { title: string; description: string; image: string; pathname?: string };

// Diz ao Google que a página existe nos dois idiomas, para ele mostrar o certo a cada pessoa
function languageLinks(pathname: string) {
  const addresses = inBothLanguages(pathname);
  if (!addresses) return [];
  const link = (rel: string, address: string, hrefLang?: string) => ({
    tagName: "link",
    rel,
    href: SITE + address,
    hrefLang,
  });
  return [
    link("canonical", addresses[languageOf(pathname)]),
    link("alternate", addresses.pt, "pt-BR"),
    link("alternate", addresses.en, "en"),
    link("alternate", addresses.pt, "x-default"),
  ];
}

export const agencyMeta = ({ title, description, image, pathname = "" }: Page) => [
  { title },
  { name: "description", content: description },
  { name: "theme-color", content: "#0e0b1f" },
  { property: "og:type", content: "website" },
  { property: "og:locale", content: languageOf(pathname) === "en" ? "en_US" : "pt_BR" },
  { property: "og:title", content: title },
  { property: "og:description", content: description },
  { property: "og:image", content: `${SITE}/agency/img/${image}.webp` },
  // Só o site público aparece no Google. Login, reserva, conta e a 404, não
  ...(inBothLanguages(pathname) ? [] : [NOINDEX]),
  ...languageLinks(pathname),
];
