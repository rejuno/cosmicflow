/*
 * ENCHE UMA CÓPIA COM OS DADOS DE EXEMPLO, e cria as noites que faltam. Rodar de novo não duplica nada.
 * Uma noite cancelada continua cancelada: basta ela existir, em qualquer situação, para o dia contar
 * como preenchido.
 */
import { agencyToday } from "../domain/agencyDay.ts";
import { sampleEmail, TOURS } from "../domain/sampleData.ts";
import { planDemoNights, planNights } from "../domain/sampleNights.ts";
import type { Db } from "./db.ts";
import { forWorkspace, MAIN_WORKSPACE } from "./workspaces.ts";

const emailIn = (workspaceId: string, email: string) =>
  sampleEmail(email, workspaceId === MAIN_WORKSPACE ? null : workspaceId);

type Person = { name: string; email: string; phone: string; role: "customer" | "guide" | "owner" };

// Os lugares são de todos, e já precisam existir
export async function fillWorkspace(
  allDb: Db,
  workspaceId: string,
  people: Person[],
  now: Date,
  withNights = true,
): Promise<void> {
  const db = forWorkspace(allDb, workspaceId);
  const places = await allDb.place.findMany({ select: { id: true, slug: true } });
  await db.user.createMany({
    data: people.map((p) => ({ ...p, email: emailIn(workspaceId, p.email) })),
    skipDuplicates: true,
  });
  await db.tour.createMany({
    data: TOURS.map(({ place: slug, ...tour }) => {
      const place = places.find((p) => p.slug === slug);
      if (!place) throw new Error(`Dados de exemplo: não encontrei "${slug}" no banco`);
      return { ...tour, placeId: place.id };
    }),
    skipDuplicates: true,
  });
  if (!withNights) return;
  // Só a demonstração tem passado: na principal, ele seria uma mentira
  await addMissingNights(allDb, now, workspaceId);
}

// Diz quantas noites criou
export async function addMissingNights(
  allDb: Db,
  now: Date,
  workspaceId = MAIN_WORKSPACE,
): Promise<number> {
  const db = forWorkspace(allDb, workspaceId);
  const today = agencyToday(now);
  const planned = workspaceId === MAIN_WORKSPACE ? planNights(today) : planDemoNights(today);
  const first = planned.map(({ date }) => date).sort()[0] ?? today;
  const [tours, guides, daysOff, existing] = await Promise.all([
    db.tour.findMany({ select: { id: true, slug: true, defaultSeats: true } }),
    db.user.findMany({ select: { id: true, email: true }, where: { active: true } }),
    db.dayOff.findMany({ select: { guideId: true, date: true } }),
    db.night.findMany({
      select: { nightDate: true, tour: { select: { slug: true } } },
      where: { nightDate: { gte: new Date(first) } },
    }),
  ]);

  const key = (tour: string, date: string) => `${tour} ${date}`;
  const filled = new Set(
    existing.map(({ nightDate, tour }) => key(tour.slug, nightDate.toISOString().slice(0, 10))),
  );

  const isOff = (id: string, date: string) =>
    daysOff.some((off) => off.guideId === id && off.date.toISOString().slice(0, 10) === date);

  const missing = planned.flatMap(({ tour: slug, guide: email, date, startsAt }) => {
    const tour = tours.find((t) => t.slug === slug);
    const guide = guides.find((g) => g.email === emailIn(workspaceId, email));
    if (!tour || !guide || filled.has(key(slug, date)) || isOff(guide.id, date)) return [];
    return [
      {
        tourId: tour.id,
        guideId: guide.id,
        nightDate: new Date(date),
        startsAt,
        seats: tour.defaultSeats,
      },
    ];
  });
  if (missing.length === 0) return 0;

  // skipDuplicates: o banco recusa um guia em duas saídas na mesma noite, e nós seguimos sem ela
  return (await db.night.createMany({ data: missing, skipDuplicates: true })).count;
}
