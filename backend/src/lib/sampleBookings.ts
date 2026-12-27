// RESERVAS DE EXEMPLO, só nas cópias de demonstração. Na principal, elas ocupariam vagas de verdade
import { randomUUID } from "node:crypto";
import { OTHER_CUSTOMERS, sampleEmail } from "../domain/sampleData.ts";
import { planBookings, planOutcomes } from "../domain/sampleNights.ts";
import type { Db } from "./db.ts";
import { forWorkspace, type WorkspaceDb } from "./workspaces.ts";

// A cópia acabou de nascer, e ninguém mais a vê: não é preciso trancar as noites
export async function addSampleBookings(allDb: Db, workspaceId: string, now: Date): Promise<void> {
  const db = forWorkspace(allDb, workspaceId);
  const emails = OTHER_CUSTOMERS.map(({ email }) => sampleEmail(email, workspaceId));
  const [nights, people] = await Promise.all([
    db.night.findMany({
      select: { id: true, seats: true, tour: { select: { priceCents: true } } },
      where: { startsAt: { gt: now } },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    }),
    db.user.findMany({
      select: { id: true },
      where: { email: { in: emails } },
      orderBy: { name: "asc" },
    }),
  ]);
  await addPastBookings(db, people, now);
  await db.booking.createMany({
    data: planBookings(nights, people.length).flatMap(({ night, customer, people: count }) => {
      const [chosen, person] = [nights[night], people[customer]];
      if (!chosen || !person) return [];
      return {
        nightId: chosen.id,
        customerId: person.id,
        people: count,
        unitPriceCents: chosen.tour.priceCents,
        idempotencyKey: randomUUID(),
      };
    }),
  });
}

const TEN_DAYS = 10 * 24 * 60 * 60 * 1000;

// As noites que já aconteceram, com o que foi pago e quem faltou
async function addPastBookings(db: WorkspaceDb, people: { id: string }[], now: Date) {
  const nights = await db.night.findMany({
    select: {
      id: true,
      seats: true,
      startsAt: true,
      guideId: true,
      tour: { select: { priceCents: true } },
    },
    where: { startsAt: { lte: now } },
    orderBy: [{ startsAt: "asc" }, { id: "asc" }],
  });
  const plan = planBookings(nights, people.length);
  const outcomes = planOutcomes(plan.length);
  const rows = plan.flatMap(({ night, customer, people: count }, i) => {
    const [chosen, person, outcome] = [nights[night], people[customer], outcomes[i]];
    if (!chosen || !person || !outcome) return [];
    return [{ id: randomUUID(), chosen, person, count, ...outcome }];
  });
  await db.booking.createMany({
    data: rows.map(({ id, chosen, person, count, attendance }) => ({
      id,
      nightId: chosen.id,
      customerId: person.id,
      people: count,
      unitPriceCents: chosen.tour.priceCents,
      idempotencyKey: randomUUID(),
      createdAt: new Date(chosen.startsAt.getTime() - TEN_DAYS),
      attendance,
    })),
  });
  await db.payment.createMany({
    data: rows.flatMap(({ id, chosen, count, method }) =>
      method
        ? [
            {
              bookingId: id,
              amountCents: count * chosen.tour.priceCents,
              method,
              receivedBy: chosen.guideId,
              createdAt: chosen.startsAt,
            },
          ]
        : [],
    ),
  });
}
