// O IDIOMA DA PÁGINA e o que depende dele. Fora do site público, é sempre português
import { useLocation } from "react-router";
import { linksIn } from "../content/links";
import { FORMATS } from "../lib/formatIn";
import { languageOf, type SiteLanguage } from "../lib/language";

export const useSiteLanguage = (): SiteLanguage => languageOf(useLocation().pathname);

export const useTexts = <T>(texts: Record<SiteLanguage, T>): T => texts[useSiteLanguage()];

export const useLinks = () => linksIn(useSiteLanguage());

export const useFormat = () => FORMATS[useSiteLanguage()];
