/*
 * OS DOIS IDIOMAS DO SITE PÚBLICO: o idioma está no endereço, nunca escondido no navegador.
 * Assim cada página tem um link em cada idioma, que pode ser enviado para alguém ou achado no Google.
 * Login, reserva, comprovante e o sistema existem só em português.
 */
export type SiteLanguage = "pt" | "en";

// O endereço principal do site, para o Google e as prévias de link
export const SITE = "https://cosmicflow-eta.vercel.app";

// As páginas que existem nos dois idiomas. As rotas, as páginas prontas e o botão PT/EN saem daqui
export const PUBLIC_PAGES = {
  home: { pt: "/", en: "/en" },
  tours: { pt: "/passeios", en: "/en/tours" },
  tour: { pt: "/passeios/:slug", en: "/en/tours/:slug" },
  explore: { pt: "/explorar", en: "/en/explore" },
  about: { pt: "/sobre", en: "/en/about" },
  privacy: { pt: "/privacidade", en: "/en/privacy" },
};
export type PublicPage = keyof typeof PUBLIC_PAGES;

export const pageAddress = (page: PublicPage, language: SiteLanguage, slug = "") =>
  PUBLIC_PAGES[page][language].replace(":slug", slug);

export const languageOf = (pathname: string): SiteLanguage =>
  /^\/en(\/|$)/.test(pathname) ? "en" : "pt";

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
