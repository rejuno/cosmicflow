/*
 * OS PASSEIOS QUE A DONA EDITA. O preço combinado fica copiado em cada reserva: mudar aqui
 * não muda o que já foi reservado.
 */
import { changesBetween } from "../domain/audit.ts";
import type { TourBody } from "../schemas/agenda.ts";
import { record } from "./audit.ts";
import { inTransaction, workspaceDb } from "./workspaces.ts";

export function findOfficeTours(workspaceId: string, now: Date) {
  return workspaceDb(workspaceId).tour.findMany({
    select: {
      slug: true,
      name: true,
      summary: true,
      priceCents: true,
      defaultSeats: true,
      durationMinutes: true,
      place: { select: { name: true, city: true } },
      _count: { select: { nights: { where: { status: "open", startsAt: { gt: now } } } } },
    },
    orderBy: { name: "asc" },
  });
}

// Diz se o passeio existe
export function changeTour(
  workspaceId: string,
  actorId: string,
  slug: string,
  { priceCents, defaultSeats, summary }: TourBody,
): Promise<boolean> {
  return inTransaction(workspaceId, async ({ db, lockTour }) => {
    await lockTour(slug); // duas mudanças juntas: o "antes" da segunda é o "depois" da primeira
    const tour = await db.tour.findFirst({
      select: { id: true, name: true, priceCents: true, defaultSeats: true, summary: true },
      where: { slug },
    });
    if (!tour) return false;
    const changes = changesBetween([
      { field: "price", from: tour.priceCents, to: priceCents },
      { field: "usualSeats", from: tour.defaultSeats, to: defaultSeats },
      { field: "summary", from: tour.summary, to: summary },
    ]);
    if (changes.length === 0) return true;
    await db.tour.update({ where: { id: tour.id }, data: { priceCents, defaultSeats, summary } });
    await record(db, actorId, { kind: "tour_changed", details: { tour: tour.name, changes } });
    return true;
  });
}
