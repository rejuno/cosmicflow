/*
 * SERVIÇO DAS NOITES: junta o banco com a nota do céu. Não conhece o Express.
 * A previsão é um extra: se ela falhar ou demorar, a lista sai do mesmo jeito, sem a nota.
 */
import { freeSeats } from "../domain/bookings.ts";
import { findNights } from "../lib/catalog.ts";
import type { NightList, NightsQuery } from "../schemas/catalog.ts";
import { getNightSky } from "./nightSky.ts";
import { renewSampleNights } from "./sampleNights.ts";

// Sem workspaceId, vale a cópia principal: a do site público
export async function listNights(query: NightsQuery, workspaceId?: string): Promise<NightList> {
  const { tour, from, to, page, pageSize } = query;
  // A cópia de uma demonstração vive 24 horas: ela não chega a precisar de noites novas
  if (!workspaceId) await renewSampleNights();
  const { nights, total } = await findNights(
    {
      tour,
      from,
      to,
      startsAfter: new Date(),
      skip: (page - 1) * pageSize,
      take: pageSize,
    },
    workspaceId,
  );

  // As notas saem juntas, e noites do mesmo lugar dividem uma busca só (ver skyScore.ts)
  const data = await Promise.all(
    nights.map(
      async ({ nightDate, startsAt, bookings, tour: { place, ...tourInfo }, ...night }) => {
        const date = nightDate.toISOString().slice(0, 10);
        return {
          ...night,
          freeSeats: freeSeats(night.seats, bookings),
          date,
          startsAt: startsAt.toISOString(),
          tour: tourInfo,
          sky: await getNightSky(Number(place.latitude), Number(place.longitude), date),
        };
      },
    ),
  );
  return { data, page, pageSize, total };
}
