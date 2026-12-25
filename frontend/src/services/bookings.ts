// RESERVAS: fazer, ver uma e ver todas. Quem reserva sai do cookie do login, nunca daqui
import { getOwn, send } from "./account";
import type { Booking, NewBooking, Night, Tour } from "./types";

export const createBooking = async (data: NewBooking): Promise<Booking> =>
  (await send("/v1/bookings", data)).json();

export const getBooking = (id: string) => getOwn<Booking>(`/v1/bookings/${encodeURIComponent(id)}`);

export const getBookings = async () => (await getOwn<{ data: Booking[] }>("/v1/bookings")).data;

// Na demonstração, cada visitante tem os próprios passeios e noites
export const getMyTours = async () => (await getOwn<{ data: Tour[] }>("/v1/me/tours")).data;
export const getMyNights = async () =>
  (await getOwn<{ data: Night[] }>("/v1/me/nights?pageSize=50")).data;
