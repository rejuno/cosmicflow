import { afterAll, beforeEach, expect, it } from "vitest";
import { seed, seedIfEmpty } from "../../prisma/seed.ts";
import { addMissingNights } from "../../src/lib/sampleNights.ts";
import { MAIN_WORKSPACE } from "../../src/lib/workspaces.ts";
import { clearDb, db } from "./testDb.ts";

const slug = (slug: string) => ({ workspaceId_slug: { workspaceId: MAIN_WORKSPACE, slug } });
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
  await db.tour.update({ where: slug("familia"), data: { priceCents: 15000 } });

  await seed(db, NOW);

  expect(await db.night.count()).toBe(nights);
  const familia = await db.tour.findUniqueOrThrow({ where: slug("familia") });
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

const DAY = 24 * 60 * 60 * 1000;
const inDays = (days: number) => new Date(NOW.getTime() + days * DAY);
const lastNight = async () =>
  (await db.night.findFirstOrThrow({ orderBy: { nightDate: "desc" } })).nightDate;

it("dias depois, cria só as noites que faltam até completar 30 dias", async () => {
  await seed(db, NOW);
  const before = await db.night.count();

  const added = await addMissingNights(db, inDays(7));

  expect(added).toBe(6); // uma semana inteira da agenda
  expect(await db.night.count()).toBe(before + 6);
  expect((await lastNight()) > inDays(33)).toBe(true);
  expect(await addMissingNights(db, inDays(7))).toBe(0);
});

it("volta a ter noites mesmo depois de meses sem visita", async () => {
  await seed(db, NOW);
  await addMissingNights(db, inDays(120));
  expect(await db.night.count({ where: { startsAt: { gt: inDays(120) } } })).toBeGreaterThan(20);
});

it("renovar não traz de volta a noite cancelada, e usa as vagas que a dona definiu", async () => {
  await seed(db, NOW);
  const night = await db.night.findFirstOrThrow({ orderBy: { startsAt: "asc" } });
  await db.night.update({ where: { id: night.id }, data: { status: "cancelled" } });
  await db.tour.update({ where: slug("astrofoto"), data: { defaultSeats: 4 } });

  await addMissingNights(db, inDays(7));

  const sameDay = { tourId: night.tourId, nightDate: night.nightDate };
  expect(await db.night.findMany({ where: sameDay })).toHaveLength(1);
  const newest = await db.night.findFirstOrThrow({
    where: { tour: { slug: "astrofoto" } },
    orderBy: { nightDate: "desc" },
  });
  expect(newest.seats).toBe(4);
});

it("guia que saiu da equipe não recebe noite nova", async () => {
  await seed(db, NOW);
  const bia = await db.user.update({
    where: { email: "bia@trilhaceleste.example" },
    data: { active: false },
  });
  const before = await db.night.count({ where: { guideId: bia.id } });
  await addMissingNights(db, inDays(14));
  expect(await db.night.count({ where: { guideId: bia.id } })).toBe(before);
});

it("dois servidores renovando ao mesmo tempo não duplicam noites", async () => {
  await seed(db, NOW);
  const before = await db.night.count();
  await Promise.all([addMissingNights(db, inDays(7)), addMissingNights(db, inDays(7))]);
  expect(await db.night.count()).toBe(before + 6);
});
