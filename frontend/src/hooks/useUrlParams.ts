import { useSyncExternalStore } from "react";
import { useSearchParams } from "react-router";

const never = () => () => {};

// O que vem depois do "?". Na página gerada na publicação isso ainda não existe: devolve null
export function useUrlParams(): URLSearchParams | null {
  const [params] = useSearchParams();
  const inBrowser = useSyncExternalStore(
    never,
    () => true,
    () => false,
  );
  return inBrowser ? params : null;
}
