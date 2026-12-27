// O TRABALHO DO GUIA. O servidor confere, em cada pedido, de quem é a noite
import { getOwn, send } from "./account";
import type {
  Attendance,
  GuideHome,
  NewReport,
  NightDetail,
  NightsDone,
  PaymentMethod,
} from "./types";

export const getGuideHome = () => getOwn<GuideHome>("/v1/guide");
export const getNightsDone = () => getOwn<NightsDone>("/v1/guide/nights-done");

const readDays = async (response: Response) => ((await response.json()) as { data: string[] }).data;
export const getDaysOff = async () => (await getOwn<{ data: string[] }>("/v1/guide/days-off")).data;
export const setDayOff = async ({ date, off }: { date: string; off: boolean }) =>
  readDays(
    await send(`/v1/guide/days-off/${encodeURIComponent(date)}`, {}, off ? "PUT" : "DELETE"),
  );

const readNight = async (response: Response) => (await response.json()) as NightDetail;
const night = (id: string, part: string) => `/v1/agenda/nights/${encodeURIComponent(id)}/${part}`;
const booking = (id: string, part: string) =>
  `/v1/guide/bookings/${encodeURIComponent(id)}/${part}`;

export const markPrep = async (id: string, data: { item: string; done: boolean }) =>
  readNight(await send(night(id, "prep"), data, "PUT"));
export const sendReport = async (id: string, data: NewReport) =>
  readNight(await send(night(id, "report"), data, "PUT"));

export const askSwap = async (id: string, reason: string) =>
  readNight(await send(night(id, "swap"), { reason }));
export const withdrawSwap = async (id: string) =>
  readNight(await send(night(id, "swap"), {}, "DELETE"));
export const refuseSwap = async (id: string) => readNight(await send(night(id, "swap/refuse")));

export const markInField = async (id: string, attendance: Attendance) =>
  readNight(await send(booking(id, "attendance"), { attendance }, "PUT"));
export const receiveInField = async (id: string, method: PaymentMethod) =>
  readNight(await send(booking(id, "payment"), { method }));
