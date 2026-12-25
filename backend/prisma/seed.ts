/*
 * DADOS DE EXEMPLO, os mesmos da demonstração. Rode com: npm run db:setup
 * Todas as pessoas são inventadas. Só acrescenta o que falta: rodar de novo não duplica
 * nem desfaz o que você mudou.
 * No Render, roda com --if-empty: só na primeira vez. Depois, quem renova as noites é o servidor
 * (src/services/sampleNights.ts).
 */
import "dotenv/config";
import { createDb, type Db } from "../src/lib/db.ts";
import { addMissingNights } from "../src/lib/sampleNights.ts";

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

const TEAM = [
  {
    name: "Marina Lopes",
    email: "marina@trilhaceleste.example",
    phone: "(62) 99999-0002",
    role: "owner" as const,
  },
  {
    name: "Caio Reis",
    email: "caio@trilhaceleste.example",
    phone: "(62) 99999-0003",
    role: "guide" as const,
  },
  {
    name: "Bia Santos",
    email: "bia@trilhaceleste.example",
    phone: "(62) 99999-0004",
    role: "guide" as const,
  },
];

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
  },
  {
    slug: "astrofoto",
    place: "parque-nacional",
    name: "Astrofotografia da Via Láctea",
    summary: "Aprenda a fotografar o céu com tripé e câmera. Pequeno grupo, longa exposição.",
    priceCents: 26000,
    defaultSeats: 6,
    durationMinutes: 240,
  },
  {
    slug: "familia",
    place: "sao-jorge",
    name: "Noite das constelações em família",
    summary: "Histórias do céu indígena e mitologia, pensadas para crianças a partir de 6 anos.",
    priceCents: 12000,
    defaultSeats: 12,
    durationMinutes: 120,
  },
];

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

  await addMissingNights(db, now);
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
