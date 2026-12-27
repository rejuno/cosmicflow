/*
 * SERVIÇO DAS RESERVAS: transforma o resultado do banco em resposta. Não conhece o Express.
 */
import { HttpError } from "../lib/errors.ts";
import {
  cancelBooking,
  createBooking,
  findBooking,
  findBookingDetail,
  findBookings,
  saveTravelers,
  type BookingResult,
  type NewBooking,
  type OwnBooking,
} from "../lib/bookings.ts";
import {
  canCancel,
  cancelAnswer,
  cancelDependsOnSky,
  freeCancelUntil,
  type CancelAnswer,
} from "../domain/bookings.ts";
import type { NightSky } from "../schemas/catalog.ts";
import type { Booking, BookingDetail, TravelersBody } from "../schemas/bookings.ts";
import { wakeCourier } from "./courier.ts";
import { getNightSky } from "./nightSky.ts";

type BookingRow = NonNullable<Awaited<ReturnType<typeof findBooking>>>;

// Campo por campo: uma coluna nova na consulta não vai parar na resposta sem querer
function toBooking({ night, ...booking }: BookingRow): Booking {
  const { id, status, people, unitPriceCents, createdAt } = booking;
  const { slug, name, place } = night.tour;
  return {
    id,
    status,
    people,
    unitPriceCents,
    totalCents: unitPriceCents * people,
    createdAt: createdAt.toISOString(),
    night: {
      id: night.id,
      date: night.nightDate.toISOString().slice(0, 10),
      startsAt: night.startsAt.toISOString(),
      tour: { slug, name },
      place: { name: place.name, city: place.city },
      guide: { name: night.guide.name },
    },
  };
}

export function refusal(
  { reason, freeSeats }: Extract<BookingResult, { status: "refused" }>,
  byStaff = false,
): HttpError {
  switch (reason) {
    case "not_found":
      return new HttpError(404, "Noite não encontrada");
    case "closed":
      return new HttpError(409, "Esta noite foi cancelada. Escolha outra.");
    case "started":
      return new HttpError(409, "Este passeio já começou. Escolha outra noite.");
    case "repeated":
      return new HttpError(
        409,
        byStaff
          ? "Este cliente já tem uma reserva nesta noite"
          : "Você já tem uma reserva nesta noite",
      );
    case "customer_not_found":
      return new HttpError(400, "Confira os campos", { customerId: "Escolha o cliente" });
    case "key_reused":
      return new HttpError(409, "Este pedido já foi usado em outra reserva. Tente de novo.");
    case "price_changed":
      return new HttpError(
        409,
        "O preço deste passeio acabou de mudar. Confira o novo total antes de confirmar.",
      );
    case "full":
      if (freeSeats === 0) return new HttpError(409, "Esta noite acabou de lotar. Escolha outra.");
      return new HttpError(
        409,
        freeSeats === 1
          ? "Resta só 1 vaga nesta noite"
          : `Restam só ${freeSeats} vagas nesta noite`,
      );
  }
}

/* UMA RESERVA ABERTA */

type DetailRow = NonNullable<Awaited<ReturnType<typeof findBookingDetail>>>;

// De outra pessoa ou inexistente: a resposta é a mesma, para não confirmar que ela existe
const notFound = () => new HttpError(404, "Reserva não encontrada");

async function readDetail(own: OwnBooking): Promise<DetailRow> {
  const row = await findBookingDetail(own);
  if (!row) throw notFound();
  return row;
}

function skyOf({ night }: DetailRow): Promise<NightSky> {
  const { latitude, longitude } = night.tour.place;
  const date = night.nightDate.toISOString().slice(0, 10);
  return getNightSky(Number(latitude), Number(longitude), date);
}

const levelOf = (sky: NightSky) => (sky.status === "available" ? sky.level : null);

export async function getBookingDetail(own: OwnBooking, now = new Date()): Promise<BookingDetail> {
  const row = await readDetail(own);
  const { customer, travelers, guideNote, cancelledAt, cancelReason } = row;
  const { startsAt } = row.night;
  const sky: NightSky = startsAt > now ? await skyOf(row) : { status: "unavailable" };
  const checkedIn = row.attendance !== null;
  const answer = cancelAnswer({ now, startsAt, status: row.status, sky: levelOf(sky), checkedIn });
  const { emergencyContactName: name, emergencyContactPhone: phone } = customer;

  return {
    ...toBooking(row),
    travelers: travelers.map((traveler) => traveler.name),
    guideNote,
    emergencyContact: name && phone ? { name, phone } : null,
    sky,
    cancellation: {
      allowed: canCancel(answer),
      answer,
      freeUntil: freeCancelUntil(startsAt).toISOString(),
    },
    cancelledAt: cancelledAt && cancelledAt.toISOString(),
    cancelReason,
  };
}

const CANCEL_REFUSALS: Partial<Record<CancelAnswer, string>> = {
  started: "Este passeio já começou",
  too_late: "Faltam menos de 48 horas para o passeio. Fale com a agência para cancelar.",
  checked_in: "Sua chegada já foi registrada. Fale com quem está guiando.",
  sky_unknown:
    "Faltam menos de 48 horas, e não conseguimos conferir a previsão do céu agora. Tente de novo em instantes ou fale com a agência.",
};

// Cancelar de novo uma reserva já cancelada dá certo: o resultado é o mesmo
export async function cancel(own: OwnBooking, now = new Date()): Promise<BookingDetail> {
  const row = await readDetail(own);
  // Quem busca a nota é o servidor. O navegador não manda motivo nenhum
  const sky = cancelDependsOnSky(row.night.startsAt, now) ? levelOf(await skyOf(row)) : null;
  const refusalText = CANCEL_REFUSALS[await cancelBooking(own, row.nightId, sky, now)];
  if (refusalText) throw new HttpError(409, refusalText);
  wakeCourier();
  return getBookingDetail(own, now);
}

export async function setTravelers(
  own: OwnBooking,
  body: TravelersBody,
  now = new Date(),
): Promise<BookingDetail> {
  const { people, status, night } = await readDetail(own);
  if (status === "cancelled") throw new HttpError(409, "Esta reserva foi cancelada");
  if (night.startsAt <= now) throw new HttpError(409, "Este passeio já começou");
  if (body.travelers.length !== people) {
    const message =
      people === 1 ? "Escreva o nome de quem vai" : `Escreva o nome das ${people} pessoas`;
    throw new HttpError(400, message, { travelers: message });
  }
  await saveTravelers(own, body);
  return getBookingDetail(own, now);
}

/* RESERVAR E LISTAR */

async function getBooking(workspaceId: string, customerId: string, id: string): Promise<Booking> {
  const booking = await findBooking(workspaceId, customerId, id);
  if (!booking) throw notFound();
  return toBooking(booking);
}

export async function listBookings(workspaceId: string, customerId: string): Promise<Booking[]> {
  return (await findBookings(workspaceId, customerId)).map(toBooking);
}

export async function book(request: NewBooking): Promise<{ isNew: boolean; booking: Booking }> {
  const result = await createBooking(request);
  if (result.status === "refused") throw refusal(result);
  wakeCourier();
  const booking = await getBooking(request.workspaceId, request.customerId, result.id);
  return { isNew: result.status === "created", booking };
}
