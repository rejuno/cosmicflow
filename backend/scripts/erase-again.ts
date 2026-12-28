/*
 * DEPOIS DE RESTAURAR UM BANCO, quem tinha apagado a conta volta a aparecer. Apague de novo com:
 *   npm run erase-again -- <id> <id>
 * Os ids estão no banco antigo (docs/seguranca.md, "Se perdermos o banco").
 */
import "dotenv/config";
import { z } from "zod";
import { getDb } from "../src/lib/db.ts";
import { erasePerson } from "../src/lib/privacy.ts";
import { MAIN_WORKSPACE } from "../src/lib/workspaces.ts";

for (const id of process.argv.slice(2)) {
  if (!z.uuid().safeParse(id).success) {
    console.error(`❌ ${id}: não é um id`);
    process.exitCode = 1;
    continue;
  }
  const person = await getDb().user.findFirst({
    where: { id, workspaceId: MAIN_WORKSPACE, role: "customer", erasedAt: null },
    select: { id: true },
  });
  if (!person) console.log(`${id}: não há conta de cliente para apagar`);
  else if (await erasePerson(MAIN_WORKSPACE, id, new Date())) console.log(`✅ ${id}: apagada`);
  else {
    console.error(`❌ ${id}: tem uma viagem pela frente. Cancele a reserva e rode de novo`);
    process.exitCode = 1;
  }
}
await getDb().$disconnect();
