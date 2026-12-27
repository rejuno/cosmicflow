// O VIGIA DO CÉU: os pedidos de aviso do cliente e a tela da dona
import { getOwn, send } from "./account";
import type { SkyChecked, SkyOffice, Watches } from "./types";

export const getWatches = () => getOwn<Watches>("/v1/watches");

export const setWatch = async ({ id, on }: { id: string; on: boolean }) =>
  (await (
    await send(`/v1/watches/${encodeURIComponent(id)}`, {}, on ? "PUT" : "DELETE")
  ).json()) as Watches;

export const getSkyOffice = () => getOwn<SkyOffice>("/v1/agenda/sky");

export const checkSky = async () =>
  (await (await send("/v1/agenda/sky/check")).json()) as SkyChecked;

export const changeLimit = async (limit: number) =>
  (await (await send("/v1/agenda/sky/limit", { limit }, "PUT")).json()) as SkyOffice;

export const changeAlertEmail = async ({ id, byEmail }: { id: string; byEmail: boolean }) =>
  (await (
    await send(`/v1/agenda/sky/people/${encodeURIComponent(id)}`, { byEmail }, "PUT")
  ).json()) as SkyOffice;
