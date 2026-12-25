/*
 * SERVIÇO DAS RESERVAS: transforma o resultado do banco em resposta. Não conhece o Express.
 */
import { HttpError } from "../lib/errors.ts";
import {
  createBooking,
  findBooking,
  findBookings,
  type BookingResult,
  type NewBooking,
} from "../lib/bookings.ts";
import type { Booking } from "../schemas/bookings.ts";

type BookingRow = NonNullable<Awaited<ReturnType<typeof findBooking>>>;

function toBooking({ night, createdAt, ...booking }: BookingRow): Booking {
  const { nightDate, startsAt, tour, ...rest } = night;
  const { place, ...tourInfo } = tour;
  return {
    ...booking,
    totalCents: booking.unitPriceCents * booking.people,
    createdAt: createdAt.toISOString(),
    night: {
      ...rest,
      date: nightDate.toISOString().slice(0, 10),
      startsAt: startsAt.toISOString(),
      tour: tourInfo,
      place,
    },
  };
}

function refusal({ reason, freeSeats }: Extract<BookingResult, { status: "refused" }>): HttpError {
  switch (reason) {
    case "not_found":
      return new HttpError(404, "Noite não encontrada");
    case "closed":
      return new HttpError(409, "Esta noite foi cancelada. Escolha outra.");
    case "started":
      return new HttpError(409, "Este passeio já começou. Escolha outra noite.");
    case "repeated":
      return new HttpError(409, "Você já tem uma reserva nesta noite");
    case "key_reused":
      return new HttpError(409, "Este pedido já foi usado em outra reserva. Tente de novo.");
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

export async function getBooking(
  workspaceId: string,
  customerId: string,
  id: string,
): Promise<Booking> {
  const booking = await findBooking(workspaceId, customerId, id);
  // De outra pessoa ou inexistente: a resposta é a mesma, para não confirmar que ela existe
  if (!booking) throw new HttpError(404, "Reserva não encontrada");
  return toBooking(booking);
}

export async function listBookings(workspaceId: string, customerId: string): Promise<Booking[]> {
  return (await findBookings(workspaceId, customerId)).map(toBooking);
}

export async function book(request: NewBooking): Promise<{ isNew: boolean; booking: Booking }> {
  const result = await createBooking(request);
  if (result.status === "refused") throw refusal(result);
  const booking = await getBooking(request.workspaceId, request.customerId, result.id);
  return { isNew: result.status === "created", booking };
}
