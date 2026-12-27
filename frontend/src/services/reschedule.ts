// CANCELAR UMA NOITE INTEIRA, e a resposta de cada cliente
import { getOwn, send } from "./account";
import type { NightCancel, NightCancelled, NightTargets, Offer, OfferAnswer } from "./types";

const nightAddress = (id: string) => `/v1/agenda/nights/${encodeURIComponent(id)}`;
export const getNightTargets = (id: string) => getOwn<NightTargets>(`${nightAddress(id)}/targets`);
export const cancelNight = async (id: string, data: NightCancel) =>
  (await (await send(`${nightAddress(id)}/cancel`, data)).json()) as NightCancelled;

// Pelo login. O 410, de prazo vencido, também chega aqui
const offerAddress = (id: string) => `/v1/bookings/${encodeURIComponent(id)}/reschedule`;
export const getOffer = (id: string) => getOwn<Offer>(offerAddress(id));
export const answerOffer = async (id: string, data: OfferAnswer) =>
  void (await send(offerAddress(id), data));

// Pelo link do e-mail, sem login. O código vai no corpo: no endereço, ficaria em registros
export const openLink = async (code: string) =>
  (await (await send("/v1/reschedule", { code })).json()) as Offer;
export const answerLink = async (code: string, data: OfferAnswer) =>
  void (await send("/v1/reschedule/answer", { code, ...data }));
