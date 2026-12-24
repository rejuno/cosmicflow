import { afterAll, beforeEach, expect, it } from "vitest";
import { seed, seedIfEmpty } from "../../prisma/seed.ts";
import { clearDb, db } from "./testDb.ts";

const NOW = new Date("2026-12-24T01:00:00Z"); // ainda dia 23 na Chapada

beforeEach(clearDb);
afterAll(() => db.$disconnect());

it("cria os três passeios, a equipe e as noites a partir de hoje na Chapada", async () => {
  await seed(db, NOW);

  expect(await db.tour.count()).toBe(3);
  expect(await db.user.count()).toBe(3);
  const first = await db.night.findFirstOrThrow({
    orderBy: { startsAt: "asc" },
    include: { tour: true, guide: true },
  });
  // 24/12/2026 é quinta: observação, com o Caio
  expect(first.nightDate.toISOString().slice(0, 10)).toBe("2026-12-24");
  expect(first.startsAt.toISOString()).toBe("2026-12-24T23:30:00.000Z");
  expect(first.tour.slug).toBe("observacao");
  expect(first.guide.name).toBe("Caio Reis");
});

it("rodar de novo não duplica nem desfaz uma mudança", async () => {
  await seed(db, NOW);
  const nights = await db.night.count();
  await db.tour.update({ where: { slug: "familia" }, data: { priceCents: 15000 } });

  await seed(db, NOW);

  expect(await db.night.count()).toBe(nights);
  const familia = await db.tour.findUniqueOrThrow({ where: { slug: "familia" } });
  expect(familia.priceCents).toBe(15000);
});

it("uma publicação nova não traz de volta a noite que foi cancelada", async () => {
  expect(await seedIfEmpty(db, NOW)).toBe(true);
  const nights = await db.night.count();
  const night = await db.night.findFirstOrThrow({ orderBy: { startsAt: "asc" } });
  await db.night.update({ where: { id: night.id }, data: { status: "cancelled" } });

  expect(await seedIfEmpty(db, NOW)).toBe(false);

  expect(await db.night.count()).toBe(nights);
});
