/*
 * SERVIÇO DA PÁGINA DA NOITE: quem vai, e o que a dona pode mudar. Não conhece o Express.
 */
import { guideSeesContacts, listPrep, reportOpen } from "../domain/fieldWork.ts";
import { can } from "../domain/permissions.ts";
import type { Me } from "../schemas/account.ts";
import { checkInOpen } from "../domain/checkIn.ts";
import { received, toReceive } from "../domain/agenda.ts";
import { changeNight, findAgendaNight } from "../lib/agendaNight.ts";
import { HttpError } from "../lib/errors.ts";
import type { NightBody, NightChanged, NightDetail } from "../schemas/agenda.ts";
import { toNight, wrong } from "./agenda.ts";
import { wakeCourier } from "./courier.ts";
import { toPayment } from "./desk.ts";

const notYours = () => new HttpError(403, "Esta noite não é sua");
const notFound = () => new HttpError(404, "Noite não encontrada");

export interface Staff {
  workspaceId: string;
  actor: Me;
}

export async function getNightDetail(
  { workspaceId, actor }: Staff,
  id: string,
): Promise<NightDetail> {
  const row = await findAgendaNight(workspaceId, id);
  if (!row) throw notFound();
  if (!can(actor, "travelers:read", { guideId: row.guide.id })) throw notYours();
  const { bookings, tour, cancelReason, prep, report, swaps, ...rest } = row;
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
  const [swap] = swaps;
  const contacts = actor.role === "owner" || guideSeesContacts(night.date, now);
  return {
    ...night,
    work: {
      prep: listPrep(
        tour.slug,
        prep.map(({ item }) => item),
      ),
      reportOpen: reportOpen(row, now),
      report: report && {
        sky: report.sky,
        seen: report.seen,
        issue: report.issue,
        author: report.author.name,
        date: report.updatedAt.toISOString(),
      },
      swap: toSwap(swap?.guideId === row.guide.id ? swap : undefined),
    },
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
        customer: { id: customer.id, name: customer.name, phone: contacts ? customer.phone : null },
        travelers: travelers.map((traveler) => traveler.name),
        guideNote: booking.guideNote,
        attendance: booking.attendance,
        payment: toPayment(payments[0]),
        emergencyContact:
          contacts && emergencyContactName && emergencyContactPhone
            ? { name: emergencyContactName, phone: emergencyContactPhone }
            : null,
      };
    }),
  };
}

type SwapRow = NonNullable<Awaited<ReturnType<typeof findAgendaNight>>>["swaps"][number];

// Uma troca aceita ou desfeita não diz mais nada a quem guia agora
function toSwap(swap: SwapRow | undefined): NightDetail["work"]["swap"] {
  if (!swap || (swap.outcome !== null && swap.outcome !== "refused")) return null;
  return {
    status: swap.outcome ?? "waiting",
    guide: swap.guide.name,
    reason: swap.reason,
    date: swap.createdAt.toISOString(),
  };
}

export async function editNight(staff: Staff, id: string, body: NightBody): Promise<NightChanged> {
  const result = await changeNight(staff.workspaceId, staff.actor.id, id, body);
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
    case "guide_day_off":
      throw new HttpError(409, "Quem você escolheu marcou folga nesta data");
    case "seats_taken": {
      const { taken } = result;
      const already =
        taken === 1 ? "Já há 1 pessoa reservada" : `Já há ${taken} pessoas reservadas`;
      throw new HttpError(409, `${already}: as vagas não podem ficar abaixo disso`);
    }
    case "done":
      wakeCourier();
      return { night: await getNightDetail(staff, id), notified: result.notified };
  }
}
