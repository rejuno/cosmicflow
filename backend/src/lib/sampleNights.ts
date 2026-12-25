/*
 * CRIA NO BANCO AS NOITES DE EXEMPLO QUE FALTAM. Rodar de novo não duplica nada.
 * Uma noite cancelada continua cancelada: basta ela existir, em qualquer situação, para o dia contar
 * como preenchido.
 */
import { agencyToday } from "../domain/agencyDay.ts";
import { planNights } from "../domain/sampleNights.ts";
import type { Db } from "./db.ts";

// Diz quantas noites criou
export async function addMissingNights(db: Db, now: Date): Promise<number> {
  const planned = planNights(agencyToday(now));
  const [tours, guides, existing] = await Promise.all([
    db.tour.findMany({ select: { id: true, slug: true, defaultSeats: true } }),
    db.user.findMany({ select: { id: true, email: true }, where: { active: true } }),
    db.night.findMany({
      select: { nightDate: true, tour: { select: { slug: true } } },
      where: { nightDate: { gte: new Date(agencyToday(now)) } },
    }),
  ]);

  const key = (tour: string, date: string) => `${tour} ${date}`;
  const filled = new Set(
    existing.map(({ nightDate, tour }) => key(tour.slug, nightDate.toISOString().slice(0, 10))),
  );

  const missing = planned.flatMap(({ tour: slug, guide: email, date, startsAt }) => {
    const tour = tours.find((t) => t.slug === slug);
    const guide = guides.find((g) => g.email === email);
    if (!tour || !guide || filled.has(key(slug, date))) return [];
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
