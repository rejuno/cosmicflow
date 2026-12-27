/*
 * SERVIÇO DOS PASSEIOS DA DONA: preço, vagas de costume e resumo. Não conhece o Express.
 */
import { changeTour, findOfficeTours } from "../lib/agendaTours.ts";
import { HttpError } from "../lib/errors.ts";
import type { OfficeTour, TourBody } from "../schemas/agenda.ts";

export async function listOfficeTours(workspaceId: string): Promise<OfficeTour[]> {
  const tours = await findOfficeTours(workspaceId, new Date());
  return tours.map(({ _count, ...tour }) => ({ ...tour, nextNights: _count.nights }));
}

export async function editTour(
  workspaceId: string,
  actorId: string,
  slug: string,
  body: TourBody,
): Promise<OfficeTour> {
  const found = await changeTour(workspaceId, actorId, slug, body);
  const tour = found && (await listOfficeTours(workspaceId)).find((item) => item.slug === slug);
  if (!tour) throw new HttpError(404, "Passeio não encontrado");
  return tour;
}
