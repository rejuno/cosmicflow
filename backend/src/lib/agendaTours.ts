/*
 * OS PASSEIOS QUE A DONA EDITA. O preço combinado fica copiado em cada reserva: mudar aqui
 * não muda o que já foi reservado.
 */
import type { TourBody } from "../schemas/agenda.ts";
import { workspaceDb } from "./workspaces.ts";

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
export async function changeTour(
  workspaceId: string,
  slug: string,
  { priceCents, defaultSeats, summary }: TourBody,
): Promise<boolean> {
  const data = { priceCents, defaultSeats, summary };
  const { count } = await workspaceDb(workspaceId).tour.updateMany({ where: { slug }, data });
  return count > 0;
}
