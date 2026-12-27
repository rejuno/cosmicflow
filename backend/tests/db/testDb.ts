import { createDb, type Db } from "../../src/lib/db.ts";

// Um banco só para testes. Nunca lê DATABASE_URL: os testes apagam tudo
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgresql://trilha:trilha@localhost:5432/trilha_test";

if (!new URL(TEST_DATABASE_URL).pathname.endsWith("_test")) {
  throw new Error("O banco de testes precisa terminar em _test, porque os testes apagam tudo");
}

export const db: Db = createDb(TEST_DATABASE_URL);

// Um gatilho recusa apagar pagamento. TRUNCATE não passa por ele, e só os testes o usam
export async function clearBookings(workspaceId: string): Promise<void> {
  await db.$executeRaw`TRUNCATE "payments"`;
  await db.booking.deleteMany({ where: { workspaceId } });
}

// O carteiro pode ainda estar olhando os prazos: ele lê os links e depois as noites. Trancar na
// mesma ordem evita que um fique esperando o outro para sempre
export async function clearDb(): Promise<void> {
  await db.$executeRaw`TRUNCATE "reschedule_links", "messages", "nights", "tours", "places", "users" CASCADE`;
  await db.workspace.deleteMany({ where: { expiresAt: { not: null } } }); // a principal fica
}
