/*
 * A AGENDA NO BANCO: todas as noites de um período, inclusive as passadas e as canceladas.
 * Da reserva saem só os números: quem são as pessoas não aparece aqui.
 */
import { HOLDS_SEAT } from "../domain/bookings.ts";
import { workspaceDb } from "./workspaces.ts";

// from e to em AAAA-MM-DD, os dois incluídos
export function findAgenda(workspaceId: string, from: string, to: string) {
  return workspaceDb(workspaceId).night.findMany({
    where: { nightDate: { gte: new Date(from), lte: new Date(to) } },
    select: {
      id: true,
      nightDate: true,
      startsAt: true,
      seats: true,
      status: true,
      guide: { select: { id: true, name: true } },
      bookings: {
        where: { status: { in: HOLDS_SEAT } },
        select: { people: true, unitPriceCents: true },
      },
      tour: {
        select: {
          slug: true,
          name: true,
          place: { select: { latitude: true, longitude: true } },
        },
      },
    },
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
  });
}
export type AgendaRow = Awaited<ReturnType<typeof findAgenda>>[number];
