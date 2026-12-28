// O que o Google e as prévias de link leem de cada página da Trilha Celeste
import { inBothLanguages, languageOf } from "./language";

const SITE = "https://cosmicflow-eta.vercel.app";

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
  // Enquanto o CosmicDay é a página inicial, a Trilha Celeste não aparece no Google
  { name: "robots", content: "noindex" },
  ...languageLinks(pathname),
];
