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

export async function listTours(): Promise<Tour[]> {
  return (await findTours()).map(toTour);
}

export async function getTour(slug: string): Promise<Tour | null> {
  const tour = await findTour(slug);
  return tour && toTour(tour);
}
