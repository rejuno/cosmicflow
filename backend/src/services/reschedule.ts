/*
 * SERVIÇO DA REMARCAÇÃO: a agência cancela uma noite, e cada cliente responde. Não conhece o Express.
 */
import { answerBy, linkProblem } from "../domain/reschedule.ts";
// eslint-disable-next-line no-restricted-imports -- quem abre o link do e-mail não entrou em cópia nenhuma
import { getDb } from "../lib/db.ts";
import { HttpError } from "../lib/errors.ts";
import {
  answerOffer,
  cancelNight,
  findNightGroup,
  findNightsOf,
  findOffer,
  findOfferByCode,
  type NightCancelled as CancelResult,
  type Offer as OfferRow,
  type OfferKey,
} from "../lib/reschedule.ts";
import { MAIN_WORKSPACE } from "../lib/workspaces.ts";
import { can } from "../domain/permissions.ts";
import type { Me } from "../schemas/account.ts";
import type { Night } from "../schemas/catalog.ts";
import type {
  Answered,
  CancelNightBody,
  NightCancelled,
  NightTargets,
  Offer,
  OfferAnswer,
} from "../schemas/reschedule.ts";
import { refusal } from "./bookings.ts";
import { canSendEmail, wakeCourier } from "./courier.ts";
import { listNights } from "./nights.ts";

const MANY = 50; // as próximas de um passeio: cobre os dois meses da agenda

const nightsOf = async (workspaceId: string, tour: string): Promise<Night[]> => {
  const copy = workspaceId === MAIN_WORKSPACE ? undefined : workspaceId;
  return (await listNights({ tour, page: 1, pageSize: MANY }, copy)).data;
};

/* A AGÊNCIA */

interface Staff {
  workspaceId: string;
  actor: Me;
}

const nightNotFound = () => new HttpError(404, "Noite não encontrada");
const notYours = () => new HttpError(403, "Sua conta não pode fazer isso nesta noite");

export async function listTargets(
  { workspaceId, actor }: Staff,
  id: string,
): Promise<NightTargets> {
  const group = await findNightGroup(workspaceId, id);
  if (!group) throw nightNotFound();
  if (!can(actor, "nights:change", group)) throw notYours();
  const people = group.bookings.reduce((sum, booking) => sum + booking.people, 0);
  const customers = group.bookings.map(({ customerId }) => customerId);
  const [nights, taken] = await Promise.all([
    nightsOf(workspaceId, group.tour.slug),
    findNightsOf(workspaceId, customers, new Date()),
  ]);
  return {
    people,
    data: nights
      .filter((night) => night.id !== id)
      .map(({ id, date, startsAt, guide, freeSeats, sky }) => {
        const repeated = taken.get(id) ?? 0;
        const fits = repeated === 0 && freeSeats >= people;
        return { id, date, startsAt, guide, freeSeats, sky, repeated, fits };
      }),
  };
}

const count = (n: number, one: string, many: string) => (n === 1 ? `1 ${one}` : `${n} ${many}`);

function cancelRefusal({
  reason,
  freeSeats,
  people,
}: Extract<CancelResult, { status: "refused" }>): HttpError {
  switch (reason) {
    case "closed":
      return new HttpError(409, "Só dá para cancelar uma noite que ainda vai acontecer");
    case "checked_in":
      return new HttpError(
        409,
        "Já há pagamento ou presença marcada nesta noite. Desfaça antes de cancelar.",
      );
    case "target_not_found":
      return new HttpError(400, "Confira os campos", {
        moveTo: "Escolha outra noite deste passeio",
      });
    case "target_repeated":
      return new HttpError(
        409,
        "Um cliente deste grupo já tem reserva na nova noite. Ninguém foi movido.",
      );
    case "target_full":
      return new HttpError(
        409,
        `O grupo tem ${count(people, "pessoa", "pessoas")}, e a nova noite tem ${count(freeSeats, "vaga livre", "vagas livres")}. Ninguém foi movido.`,
      );
  }
}

export async function cancelWholeNight(
  staff: Staff,
  id: string,
  { reason, moveTo }: CancelNightBody,
): Promise<NightCancelled> {
  const result = await cancelNight({ ...staff, id, reason, moveTo });
  switch (result.status) {
    case "not_found":
      throw nightNotFound();
    case "not_yours":
      throw notYours();
    case "refused":
      throw cancelRefusal(result);
    case "done":
      if (result.notified > 0) wakeCourier();
      return { notified: result.notified, movedTo: moveTo ?? null, emailed: canSendEmail() };
  }
}

/* O CLIENTE: pelo link do e-mail ou pela conta dele */

const LINK_PROBLEMS = {
  used: "Este link já foi usado. Para ver ou mudar a sua reserva, entre na sua conta.",
  replaced: "A agência mudou a data de novo, e este link não vale mais. Use o do e-mail mais novo.",
  expired: "O prazo para responder acabou. Fale com a agência: enviamos outro link.",
};
const isoDay = (date: Date) => date.toISOString().slice(0, 10);

async function toOffer({ workspaceId }: OfferKey, { booking, link }: OfferRow): Promise<Offer> {
  const { night, people } = booking;
  const { fromNight, toNight } = link;
  const [nights, taken] = await Promise.all([
    nightsOf(workspaceId, night.tour.slug),
    findNightsOf(workspaceId, [booking.customerId], new Date()),
  ]);
  return {
    bookingId: booking.id,
    tour: { slug: night.tour.slug, name: night.tour.name },
    place: { name: night.tour.place.name },
    people,
    totalCents: people * booking.unitPriceCents,
    from: { date: isoDay(fromNight.nightDate), reason: fromNight.cancelReason },
    night: toNight && {
      id: toNight.id,
      date: isoDay(toNight.nightDate),
      startsAt: toNight.startsAt.toISOString(),
      guide: { name: toNight.guide.name },
    },
    answerBy: answerBy(link).toISOString(),
    // A noite guardada também sai daqui: a reserva já ocupa um lugar nela
    nights: nights
      .filter(({ id, freeSeats }) => freeSeats >= people && !taken.has(id))
      .map(({ id, date, startsAt, freeSeats, sky }) => ({ id, date, startsAt, freeSeats, sky })),
  };
}

async function readOffer(key: OfferKey | null): Promise<Offer> {
  const row = key && (await findOffer(key));
  if (!key || !row) throw new HttpError(404, "Não encontramos uma remarcação para responder");
  const problem = linkProblem(row.link, new Date());
  if (problem) throw expiredOr(problem);
  return toOffer(key, row);
}

function expiredOr(problem: keyof typeof LINK_PROBLEMS): HttpError {
  // Se o carteiro ainda não passou, ele libera a vaga agora
  if (problem === "expired") wakeCourier();
  return new HttpError(410, LINK_PROBLEMS[problem]);
}

async function answer(key: OfferKey | null, body: OfferAnswer): Promise<Answered> {
  const result = key ? await answerOffer(key, body) : { status: "no_offer" as const };
  switch (result.status) {
    case "no_offer":
      throw new HttpError(404, "Não encontramos uma remarcação para responder");
    case "changed":
      throw new HttpError(409, "Sua reserva mudou agora há pouco. Confira de novo.");
    case "link":
      throw expiredOr(result.problem);
    case "night":
      throw refusal({ ...result, status: "refused" });
    case "done":
      wakeCourier();
      return result.answered;
  }
}

const byCode = (code: string) => findOfferByCode(getDb(), code);
export const readOfferByCode = async (code: string) => readOffer(await byCode(code));
export const answerByCode = async (code: string, body: OfferAnswer) =>
  answer(await byCode(code), body);

type Own = Required<Pick<OfferKey, "workspaceId" | "bookingId" | "customerId">>;
export const readOwnOffer = (own: Own) => readOffer(own);
export const answerOwnOffer = (own: Own, body: OfferAnswer) => answer(own, body);
