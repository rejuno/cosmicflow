// RESERVAS DE EXEMPLO, só nas cópias de demonstração. Na principal, elas ocupariam vagas de verdade
import { randomUUID } from "node:crypto";
import { agencyToday } from "../domain/agencyDay.ts";
import { OTHER_CUSTOMERS, sampleEmail } from "../domain/sampleData.ts";
import { planBookings, planOutcomes, planReports } from "../domain/sampleNights.ts";
import type { Db } from "./db.ts";
import { forWorkspace, type WorkspaceDb } from "./workspaces.ts";

// A cópia acabou de nascer, e ninguém mais a vê: não é preciso trancar as noites
export async function addSampleBookings(allDb: Db, workspaceId: string, now: Date): Promise<void> {
  const db = forWorkspace(allDb, workspaceId);
  // A noite de hoje conta como próxima, mesmo que já tenha começado: a chegada é o guia quem marca
  const today = new Date(agencyToday(now));
  const emails = OTHER_CUSTOMERS.map(({ email }) => sampleEmail(email, workspaceId));
  const [nights, people] = await Promise.all([
    db.night.findMany({
      select: { id: true, seats: true, tour: { select: { priceCents: true } } },
      where: { nightDate: { gte: today } },
      orderBy: [{ startsAt: "asc" }, { id: "asc" }],
    }),
    db.user.findMany({
      select: { id: true },
      where: { email: { in: emails } },
      orderBy: { name: "asc" },
    }),
  ]);
  await addPastBookings(db, people, today);
  await addSampleSwap(db, workspaceId, now);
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

// Um guia que pediu troca, para a dona ter o que responder. Longe o bastante para haver tempo
const ASKED_BY = "bia@trilhaceleste.example";
async function addSampleSwap(db: WorkspaceDb, workspaceId: string, now: Date) {
  const night = await db.night.findFirst({
    select: { id: true, guideId: true },
    where: {
      startsAt: { gt: new Date(now.getTime() + TEN_DAYS) },
      guide: { email: sampleEmail(ASKED_BY, workspaceId) },
    },
    orderBy: { startsAt: "asc" },
  });
  if (!night) return;
  const reason = "Tenho uma prova do mestrado na manhã seguinte.";
  await db.swapRequest.create({ data: { nightId: night.id, guideId: night.guideId, reason } });
}

const TEN_DAYS = 10 * 24 * 60 * 60 * 1000;

// As noites que já aconteceram, com o que foi pago e quem faltou
async function addPastBookings(db: WorkspaceDb, people: { id: string }[], today: Date) {
  const nights = await db.night.findMany({
    select: {
      id: true,
      seats: true,
      startsAt: true,
      guideId: true,
      tour: { select: { priceCents: true } },
    },
    where: { nightDate: { lt: today } },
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
  const reports = planReports([...new Set(rows.map(({ chosen }) => chosen))]);
  await db.nightReport.createMany({
    data: reports.map(({ night, ...report }) => ({
      ...report,
      nightId: night.id,
      authorId: night.guideId,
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
