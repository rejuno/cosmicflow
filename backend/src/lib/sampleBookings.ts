// RESERVAS DE EXEMPLO, só nas cópias de demonstração. Na principal, elas ocupariam vagas de verdade
import { randomUUID } from "node:crypto";
import { OTHER_CUSTOMERS, sampleEmail } from "../domain/sampleData.ts";
import { planBookings } from "../domain/sampleNights.ts";
import type { Db } from "./db.ts";
import { forWorkspace } from "./workspaces.ts";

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
