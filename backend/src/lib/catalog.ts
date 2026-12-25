/*
 * CONSULTAS DE PASSEIOS E NOITES
 * O site público lê a cópia principal. A de quem está em uma demonstração entra em workspaceId.
 * Cada consulta escolhe as colunas que saem: e-mail e telefone da equipe nunca são lidos aqui.
 */
import { HOLDS_SEAT } from "../domain/bookings.ts";
import { MAIN_WORKSPACE, workspaceDb } from "./workspaces.ts";

const TOUR_COLUMNS = {
  slug: true,
  name: true,
  summary: true,
  priceCents: true,
  durationMinutes: true,
  place: { select: { slug: true, name: true, city: true, latitude: true, longitude: true } },
} as const;

export function findTours(workspaceId = MAIN_WORKSPACE) {
  return workspaceDb(workspaceId).tour.findMany({ select: TOUR_COLUMNS, orderBy: { name: "asc" } });
}

export function findTour(slug: string, workspaceId = MAIN_WORKSPACE) {
  return workspaceDb(workspaceId).tour.findFirst({ select: TOUR_COLUMNS, where: { slug } });
}

export interface NightFilter {
  tour?: string | undefined;
  from?: string | undefined; // AAAA-MM-DD
  to?: string | undefined;
  startsAfter: Date;
  skip: number;
  take: number;
}

// As noites abertas que ainda não começaram, já com passeio, lugar e guia, e o total
export async function findNights(
  { tour, from, to, startsAfter, skip, take }: NightFilter,
  workspaceId = MAIN_WORKSPACE,
) {
  const where = {
    status: "open" as const,
    startsAt: { gt: startsAfter },
    nightDate: { ...(from && { gte: new Date(from) }), ...(to && { lte: new Date(to) }) },
    ...(tour && { tour: { slug: tour } }),
  };
  const db = workspaceDb(workspaceId);
  const [nights, total] = await Promise.all([
    db.night.findMany({
      where,
      select: {
        id: true,
        nightDate: true,
        startsAt: true,
        seats: true,
        guide: { select: { name: true } },
        bookings: { where: { status: { in: HOLDS_SEAT } }, select: { people: true } },
        tour: {
          select: {
            slug: true,
            name: true,
            priceCents: true,
            place: { select: { latitude: true, longitude: true } },
          },
        },
      },
      // O id desempata: sem ele, uma noite poderia se repetir entre duas páginas
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
      skip,
      take,
    }),
    db.night.count({ where }),
  ]);
  return { nights, total };
}
