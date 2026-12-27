// O BALCÃO: reservas, clientes, pagamento e presença. Só a equipe recebe resposta
import { getOwn, send } from "./account";
import type {
  BookingsFilter,
  CheckIn,
  CustomersFilter,
  DeskBooking,
  DeskBookingDetail,
  DeskCustomer,
  DeskCustomerDetail,
  DeskNewBooking,
  Page,
} from "./types";

const BOOKINGS = "/v1/agenda/bookings";
const CUSTOMERS = "/v1/agenda/customers";

// Um filtro vazio não vai no endereço
function query(filter: Record<string, string | number>): string {
  const filled = Object.entries(filter).filter(([, value]) => value !== "");
  return new URLSearchParams(filled.map(([name, value]) => [name, String(value)])).toString();
}

export const getDeskBookings = (filter: BookingsFilter, page: number) =>
  getOwn<Page<DeskBooking>>(`${BOOKINGS}?${query({ ...filter, page })}`);
export const bookingsSheet = (filter: BookingsFilter) => `${BOOKINGS}/sheet?${query(filter)}`;

const addressOf = (id: string) => `${BOOKINGS}/${encodeURIComponent(id)}`;
export const getDeskBooking = (id: string) => getOwn<DeskBookingDetail>(addressOf(id));

export const bookForCustomer = async (data: DeskNewBooking) =>
  (await (await send(BOOKINGS, data)).json()) as DeskBookingDetail;

function sendCheckIn(id: string, action: CheckIn): Promise<Response> {
  switch (action.kind) {
    case "receive":
      return send(`${addressOf(id)}/payment`, { method: action.method });
    case "undo":
      return send(`${addressOf(id)}/payment/undo`);
    case "mark":
      return send(`${addressOf(id)}/attendance`, { attendance: action.attendance }, "PUT");
    case "cancel":
      return send(`${addressOf(id)}/cancel`);
    case "link":
      return send(`${addressOf(id)}/link`);
  }
}
export const checkIn = async (id: string, action: CheckIn) =>
  (await (await sendCheckIn(id, action)).json()) as DeskBookingDetail;

export const getCustomers = (filter: CustomersFilter, page: number) =>
  getOwn<Page<DeskCustomer>>(`${CUSTOMERS}?${query({ ...filter, page })}`);
export const customersSheet = (filter: CustomersFilter) => `${CUSTOMERS}/sheet?${query(filter)}`;
export const getCustomer = (id: string) =>
  getOwn<DeskCustomerDetail>(`${CUSTOMERS}/${encodeURIComponent(id)}`);
