import { useOutletContext } from "react-router";
import type { Person } from "../services/types";
import type { useSignOut } from "./session";

export type AccountContext = { me: Person; signOut: ReturnType<typeof useSignOut> };

// Só dentro de AccountLayout: lá já se sabe quem entrou
export const useAccount = () => useOutletContext<AccountContext>();
