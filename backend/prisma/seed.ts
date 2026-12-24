/*
 * DADOS DE EXEMPLO, os mesmos da demonstração. Rode com: npm run db:setup
 * Todas as pessoas são inventadas. Só acrescenta o que falta: rodar de novo não duplica
 * nem desfaz o que você mudou.
 * No Render, roda com --if-empty: só na primeira vez. Senão, uma noite cancelada voltaria a
 * existir a cada publicação, porque o cancelamento libera a data.
 */
import "dotenv/config";
import { createDb, type Db } from "../src/lib/db.ts";

const PLACES = [
  {
    slug: "alto-paraiso",
    name: "Alto Paraíso de Goiás",
    city: "Alto Paraíso de Goiás, GO",
    latitude: -14.1325,
    longitude: -47.5103,
  },
  {
    slug: "sao-jorge",
    name: "Vila de São Jorge",
    city: "Alto Paraíso de Goiás, GO",
    latitude: -14.17,
    longitude: -47.82,
  },
  {
    slug: "parque-nacional",
    name: "Parque Nacional da Chapada dos Veadeiros",
    city: "Alto Paraíso de Goiás, GO",
    latitude: -14.16,
    longitude: -47.79,
  },
];

const MARINA = "marina@trilhaceleste.example";
const CAIO = "caio@trilhaceleste.example";
const BIA = "bia@trilhaceleste.example";

const TEAM = [
  { name: "Marina Lopes", email: MARINA, phone: "(62) 99999-0002", role: "owner" as const },
  { name: "Caio Reis", email: CAIO, phone: "(62) 99999-0003", role: "guide" as const },
  { name: "Bia Santos", email: BIA, phone: "(62) 99999-0004", role: "guide" as const },
];

// Dias da semana: 0 = domingo, 6 = sábado. Cada dia tem o e-mail de quem guia
const TOURS = [
  {
    slug: "observacao",
    place: "alto-paraiso",
    name: "Observação guiada no cerrado",
    summary:
      "Constelações, planetas e a Via Láctea a olho nu e no telescópio, com uma guia astrônoma.",
    priceCents: 18000,
    defaultSeats: 10,
    durationMinutes: 150,
    startTime: "20:30",
    guideByWeekday: new Map([
      [4, CAIO],
      [5, CAIO],
      [6, CAIO],
    ]),
  },
  {
    slug: "astrofoto",
    place: "parque-nacional",
    name: "Astrofotografia da Via Láctea",
    summary: "Aprenda a fotografar o céu com tripé e câmera. Pequeno grupo, longa exposição.",
    priceCents: 26000,
    defaultSeats: 6,
    durationMinutes: 240,
    startTime: "21:00",
    guideByWeekday: new Map([[6, BIA]]),
  },
  {
    slug: "familia",
    place: "sao-jorge",
    name: "Noite das constelações em família",
    summary: "Histórias do céu indígena e mitologia, pensadas para crianças a partir de 6 anos.",
    priceCents: 12000,
    defaultSeats: 12,
    durationMinutes: 120,
    startTime: "19:30",
    // Na sexta o Caio já guia a observação, e o banco não aceita duas saídas dele na mesma noite
    guideByWeekday: new Map([
      [0, CAIO],
      [5, MARINA],
    ]),
  },
];

const NIGHTS_AHEAD = 30;
const ONE_DAY = 24 * 60 * 60 * 1000;

// "Hoje" na Chapada, em AAAA-MM-DD
function agencyToday(now: Date): string {
  return now.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

export async function seed(db: Db, now = new Date()): Promise<void> {
  await db.place.createMany({ data: PLACES, skipDuplicates: true });
  await db.user.createMany({ data: TEAM, skipDuplicates: true });

  const placeIds = new Map((await db.place.findMany()).map((p) => [p.slug, p.id]));
  await db.tour.createMany({
    data: TOURS.map((t) => ({
      placeId: idOf(placeIds, t.place),
      slug: t.slug,
      name: t.name,
      summary: t.summary,
      priceCents: t.priceCents,
      defaultSeats: t.defaultSeats,
      durationMinutes: t.durationMinutes,
    })),
    skipDuplicates: true,
  });

  const tourIds = new Map((await db.tour.findMany()).map((t) => [t.slug, t.id]));
  const userIds = new Map((await db.user.findMany()).map((u) => [u.email, u.id]));
  const firstNight = Date.parse(`${agencyToday(now)}T00:00:00Z`);

  const nights = [];
  for (let i = 0; i < NIGHTS_AHEAD; i++) {
    const nightDate = new Date(firstNight + i * ONE_DAY);
    for (const tour of TOURS) {
      const guide = tour.guideByWeekday.get(nightDate.getUTCDay());
      if (!guide) continue;
      nights.push({
        tourId: idOf(tourIds, tour.slug),
        guideId: idOf(userIds, guide),
        nightDate,
        // O Brasil não tem mais horário de verão: Brasília é sempre UTC-3
        startsAt: new Date(`${nightDate.toISOString().slice(0, 10)}T${tour.startTime}:00-03:00`),
        seats: tour.defaultSeats,
      });
    }
  }
  await db.night.createMany({ data: nights, skipDuplicates: true });
}

// Diz se acrescentou alguma coisa
export async function seedIfEmpty(db: Db, now = new Date()): Promise<boolean> {
  if ((await db.tour.count()) > 0) return false;
  await seed(db, now);
  return true;
}

function idOf(ids: Map<string, string>, key: string): string {
  const id = ids.get(key);
  if (!id) throw new Error(`Dados de exemplo: não encontrei "${key}" no banco`);
  return id;
}

// Só quando o arquivo é rodado direto; importado por um teste, não faz nada sozinho
if (import.meta.main) {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL no arquivo .env");

  const db = createDb(url);
  const onlyIfEmpty = process.argv.includes("--if-empty");
  if (!onlyIfEmpty) await seed(db);
  else if (!(await seedIfEmpty(db))) console.log("O banco já tinha dados. Nada foi acrescentado");
  console.log(
    `✅ ${await db.tour.count()} passeios, ${await db.user.count()} pessoas e ${await db.night.count()} noites no banco`,
  );
  await db.$disconnect();
}
