/*
 * SERVIÇO DOS PASSEIOS: o que a agência vende. Não conhece o Express.
 */
import { findTour, findTours } from "../lib/catalog.ts";
import type { Tour } from "../schemas/catalog.ts";

type TourRow = Awaited<ReturnType<typeof findTours>>[number];

// O banco devolve a latitude como decimal exato; a API responde com número comum
function toTour({ place, ...tour }: TourRow): Tour {
  return {
    ...tour,
    place: { ...place, latitude: Number(place.latitude), longitude: Number(place.longitude) },
  };
}

// Sem workspaceId, vale a cópia principal: a do site público
export async function listTours(workspaceId?: string): Promise<Tour[]> {
  return (await findTours(workspaceId)).map(toTour);
}

export async function getTour(slug: string): Promise<Tour | null> {
  const tour = await findTour(slug);
  return tour && toTour(tour);
}
