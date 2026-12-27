/*
 * SERVIÇO DA PÁGINA DA NOITE: quem vai, e o que a dona pode mudar. Não conhece o Express.
 */
import { checkInOpen } from "../domain/checkIn.ts";
import { received, toReceive } from "../domain/agenda.ts";
import { changeNight, findAgendaNight } from "../lib/agendaNight.ts";
import { HttpError } from "../lib/errors.ts";
import type { NightBody, NightChanged, NightDetail } from "../schemas/agenda.ts";
import { toNight, wrong } from "./agenda.ts";
import { wakeCourier } from "./courier.ts";
import { toPayment } from "./desk.ts";

const notFound = () => new HttpError(404, "Noite não encontrada");

export async function getNightDetail(workspaceId: string, id: string): Promise<NightDetail> {
  const row = await findAgendaNight(workspaceId, id);
  if (!row) throw notFound();
  const { bookings, tour, cancelReason, ...rest } = row;
  const { name, city, latitude, longitude } = tour.place;
  const now = new Date();
  const night = await toNight(
    {
      ...rest,
      bookings,
      tour: { slug: tour.slug, name: tour.name, place: { latitude, longitude } },
    },
    now,
  );
  return {
    ...night,
    place: { name, city },
    cancelReason,
    toReceiveCents: toReceive(bookings),
    receivedCents: received(bookings),
    checkInOpen: row.status === "open" && checkInOpen(night.date, now),
    editable: row.status === "open" && row.startsAt > now,
    // Campo por campo: uma coluna nova na consulta não vai parar na resposta sem querer
    bookings: bookings.map(({ customer, travelers, payments, ...booking }) => {
      const { emergencyContactName, emergencyContactPhone } = customer;
      return {
        id: booking.id,
        status: booking.status,
        people: booking.people,
        totalCents: booking.people * booking.unitPriceCents,
        customer: { id: customer.id, name: customer.name, phone: customer.phone },
        travelers: travelers.map((traveler) => traveler.name),
        guideNote: booking.guideNote,
        attendance: booking.attendance,
        payment: toPayment(payments[0]),
        emergencyContact:
          emergencyContactName && emergencyContactPhone
            ? { name: emergencyContactName, phone: emergencyContactPhone }
            : null,
      };
    }),
  };
}

export async function editNight(
  workspaceId: string,
  actorId: string,
  id: string,
  body: NightBody,
): Promise<NightChanged> {
  const result = await changeNight(workspaceId, actorId, id, body);
  switch (result.status) {
    case "not_found":
      throw notFound();
    case "closed":
      throw new HttpError(409, "Só dá para mudar uma noite que ainda vai acontecer");
    case "past_time":
      throw wrong("time", "Esse horário já passou");
    case "guide_not_found":
      throw wrong("guideId", "Escolha quem vai guiar");
    case "guide_busy":
      throw new HttpError(409, "Quem guia já tem um passeio nesta noite");
    case "seats_taken": {
      const { taken } = result;
      const already =
        taken === 1 ? "Já há 1 pessoa reservada" : `Já há ${taken} pessoas reservadas`;
      throw new HttpError(409, `${already}: as vagas não podem ficar abaixo disso`);
    }
    case "done":
      if (result.notified > 0) wakeCourier();
      return { night: await getNightDetail(workspaceId, id), notified: result.notified };
  }
}
