import { useLocation } from "react-router";
import { useUrlParams } from "./useUrlParams";

// O código do link que chegou por e-mail. Fica depois do "#", que o navegador não manda a servidor
// nenhum. null: a página gerada na publicação, que ainda não sabe
export function useLinkCode(): string | null {
  const { hash } = useLocation();
  const inBrowser = useUrlParams() !== null;
  return inBrowser ? (new URLSearchParams(hash.slice(1)).get("codigo") ?? "") : null;
}

// O link do convite traz também a palavra "convite". Só muda o texto da tela: quem confere é o servidor
export function useIsInvite(): boolean {
  const { hash } = useLocation();
  const inBrowser = useUrlParams() !== null;
  return inBrowser && new URLSearchParams(hash.slice(1)).has("convite");
}
