/*
 * CRIA A PRIMEIRA DONA, que depois convida o resto da equipe pela tela. Rode com:
 *   npm run create-owner -- "Nome Sobrenome" nome@empresa.com
 * Mostra um link para ela criar a própria senha. Ele vale 7 dias e uma vez: não o publique.
 */
import "dotenv/config";
import { getAuth } from "../src/lib/auth.ts";
import { getDb, type Db } from "../src/lib/db.ts";
import { MAIN_WORKSPACE } from "../src/lib/workspaces.ts";
import { email as emailSchema, fullName } from "../src/schemas/account.ts";

// O link, ou o motivo de não criar
export async function createOwner(
  db: Db,
  input: { name: string; email: string },
): Promise<{ link: string } | { problem: string }> {
  const name = fullName.safeParse(input.name);
  const email = emailSchema.safeParse(input.email);
  if (!name.success) return { problem: "Escreva nome e sobrenome, entre aspas" };
  if (!email.success) return { problem: "O e-mail não tem o formato certo" };

  let user = await db.user.findUnique({ where: { email: email.data } });
  // Rodar de novo só dá outro link a quem ainda não criou a senha. Uma conta que já existe nunca
  // vira dona por aqui
  if (
    user &&
    (user.role !== "owner" || user.emailVerified || user.workspaceId !== MAIN_WORKSPACE)
  ) {
    return { problem: "Esse e-mail já tem conta" };
  }
  user ??= await db.user.create({ data: { name: name.data, email: email.data, role: "owner" } });

  const { code } = await getAuth().api.createLinkCode({
    body: { userId: user.id, kind: "team_invite" },
  });
  const site = process.env.ALLOWED_ORIGINS?.split(",")[0]?.trim() || "http://localhost:5173";
  return { link: `${site}/trilha-celeste/nova-senha#convite&codigo=${code}` };
}

if (import.meta.main) {
  const [name = "", email = ""] = process.argv.slice(2);
  const result = await createOwner(getDb(), { name, email });
  if ("problem" in result) {
    console.error(
      `❌ ${result.problem}\nExemplo: npm run create-owner -- "Rita Alves" rita@empresa.com`,
    );
    process.exitCode = 1;
  } else {
    console.log(`✅ Abra este link para criar a senha. Ele vale 7 dias e uma vez:\n${result.link}`);
    console.log("Depois de entrar, ative o código do celular em Meus dados.");
  }
  await getDb().$disconnect();
}
