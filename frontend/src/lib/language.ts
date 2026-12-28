/*
 * OS DOIS IDIOMAS DO SITE PÚBLICO: o idioma está no endereço, nunca escondido no navegador.
 * Assim cada página tem um link em cada idioma, que pode ser enviado para alguém ou achado no Google.
 * Login, reserva, comprovante e o sistema existem só em português.
 */
export type SiteLanguage = "pt" | "en";

// As páginas que existem nos dois idiomas. As rotas, as páginas prontas e o botão PT/EN saem daqui
export const PUBLIC_PAGES = {
  home: { pt: "/trilha-celeste", en: "/trilha-celeste/en" },
  tours: { pt: "/trilha-celeste/passeios", en: "/trilha-celeste/en/tours" },
  tour: { pt: "/trilha-celeste/passeios/:slug", en: "/trilha-celeste/en/tours/:slug" },
  explore: { pt: "/trilha-celeste/explorar", en: "/trilha-celeste/en/explore" },
  about: { pt: "/trilha-celeste/sobre", en: "/trilha-celeste/en/about" },
  privacy: { pt: "/trilha-celeste/privacidade", en: "/trilha-celeste/en/privacy" },
};
export type PublicPage = keyof typeof PUBLIC_PAGES;

export const pageAddress = (page: PublicPage, language: SiteLanguage, slug = "") =>
  PUBLIC_PAGES[page][language].replace(":slug", slug);

export const languageOf = (pathname: string): SiteLanguage =>
  /^\/trilha-celeste\/en(\/|$)/.test(pathname) ? "en" : "pt";

// O endereço da mesma página nos dois idiomas. null: esta página só existe em português
export function inBothLanguages(pathname: string): Record<SiteLanguage, string> | null {
  // Ao gerar a página pronta, o endereço vem com uma barra no fim
  const address = pathname.replace(/(.)\/$/, "$1");
  const language = languageOf(address);
  for (const page of Object.keys(PUBLIC_PAGES) as PublicPage[]) {
    const [before, after] = PUBLIC_PAGES[page][language].split(":slug");
    const slug = after === undefined ? "" : address.slice(before.length);
    const matches =
      after === undefined
        ? address === before
        : address.startsWith(before) && /^[a-z0-9-]+$/.test(slug);
    if (matches) return { pt: pageAddress(page, "pt", slug), en: pageAddress(page, "en", slug) };
  }
  return null;
}

// Obriga os dois idiomas a terem os mesmos textos: faltou um, o TypeScript acusa
export const inTwoLanguages = <T>(texts: { pt: T; en: NoInfer<T> }): Record<SiteLanguage, T> =>
  texts;
