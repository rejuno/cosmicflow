/*
 * DADOS DE EXEMPLO, os mesmos da demonstração. Rode com: npm run db:setup
 * Todas as pessoas são inventadas. Só acrescenta o que falta: rodar de novo não duplica
 * nem desfaz o que você mudou.
 * No Render, roda com --if-empty: só na primeira vez. Depois, quem renova as noites é o servidor
 * (src/services/sampleNights.ts).
 */
import "dotenv/config";
import { PLACES, TEAM } from "../src/domain/sampleData.ts";
import { createDb, type Db } from "../src/lib/db.ts";
import { fillWorkspace } from "../src/lib/sampleNights.ts";
import { hasSampleData } from "../src/lib/options.ts";
import { MAIN_WORKSPACE } from "../src/lib/workspaces.ts";

export async function seed(db: Db, now = new Date()): Promise<void> {
  await db.place.createMany({ data: PLACES, skipDuplicates: true });
  // SAMPLE_DATA=off: só os lugares e os passeios, sem a equipe inventada nem as noites
  const withPeople = hasSampleData();
  await fillWorkspace(db, MAIN_WORKSPACE, withPeople ? TEAM : [], now, withPeople);
}

// Diz se acrescentou alguma coisa
export async function seedIfEmpty(db: Db, now = new Date()): Promise<boolean> {
  if ((await db.tour.count()) > 0) return false;
  await seed(db, now);
  return true;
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
