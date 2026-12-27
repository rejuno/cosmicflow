// A AGENDA DA AGÊNCIA. Só a dona recebe: para os outros, o servidor responde 403
import { getOwn, send } from "./account";
import type {
  Activities,
  AgendaNight,
  GuideInvite,
  NewNights,
  NightChange,
  NightChanged,
  NightDetail,
  NightOptions,
  NightsResult,
  OfficeTour,
  Overview,
  Team,
  TeamMember,
  TourChange,
} from "./types";

// month: "2026-12"
export const getAgenda = async (month: string) =>
  (await getOwn<{ data: AgendaNight[] }>(`/v1/agenda?month=${encodeURIComponent(month)}`)).data;

export const getTeam = () => getOwn<Team>("/v1/team");

const readMember = async (response: Response) => (await response.json()) as TeamMember;
const memberAddress = (id: string) => `/v1/team/${encodeURIComponent(id)}`;

export const inviteGuide = async (data: GuideInvite) => readMember(await send("/v1/team", data));

export const inviteAgain = async (id: string) =>
  readMember(await send(`${memberAddress(id)}/invite`));

export const changeAccess = async ({ id, active }: { id: string; active: boolean }) =>
  readMember(await send(`${memberAddress(id)}/access`, { active }, "PUT"));

export const getActivities = (page: number) => getOwn<Activities>(`/v1/activities?page=${page}`);

export const getOverview = () => getOwn<Overview>("/v1/agenda/overview");

export const getNightOptions = () => getOwn<NightOptions>("/v1/agenda/options");

export const openNights = async (data: NewNights) =>
  (await (await send("/v1/agenda/nights", data)).json()) as NightsResult;

const nightAddress = (id: string) => `/v1/agenda/nights/${encodeURIComponent(id)}`;

export const getAgendaNight = (id: string) => getOwn<NightDetail>(nightAddress(id));

export const changeNight = async (id: string, data: NightChange) =>
  (await (await send(nightAddress(id), data, "PUT")).json()) as NightChanged;

export const getOfficeTours = async () =>
  (await getOwn<{ data: OfficeTour[] }>("/v1/agenda/tours")).data;

export const changeTour = async (slug: string, data: TourChange) =>
  (await (
    await send(`/v1/agenda/tours/${encodeURIComponent(slug)}`, data, "PUT")
  ).json()) as OfficeTour;
