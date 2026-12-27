// A AGENDA DA AGÊNCIA. Só a dona recebe: para os outros, o servidor responde 403
import { getOwn, send } from "./account";
import type {
  AgendaNight,
  NewNights,
  NightOptions,
  NightsResult,
  Overview,
  TeamMember,
} from "./types";

// month: "2026-12"
export const getAgenda = async (month: string) =>
  (await getOwn<{ data: AgendaNight[] }>(`/v1/agenda?month=${encodeURIComponent(month)}`)).data;

export const getTeam = async () => (await getOwn<{ data: TeamMember[] }>("/v1/team")).data;

export const getOverview = () => getOwn<Overview>("/v1/agenda/overview");

export const getNightOptions = () => getOwn<NightOptions>("/v1/agenda/options");

export const openNights = async (data: NewNights) =>
  (await (await send("/v1/agenda/nights", data)).json()) as NightsResult;
