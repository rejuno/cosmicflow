/*
 * ENSAIO DE RESTAURAÇÃO: uma cópia de segurança só existe depois que alguém conseguiu voltar dela.
 * Copia o banco de DATABASE_URL, restaura em um banco novo, compara tudo e apaga os dois. Rode com:
 *   npm run backup:rehearse
 * O banco original só é lido. Precisa do pg_dump na mesma versão do banco (18), no PATH ou em PG_BIN.
 * RESTORE_URL restaura em outro servidor. Sem ela, usa o mesmo.
 */
import "dotenv/config";
import { execFile } from "node:child_process";
import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { createDb } from "../src/lib/db.ts";

const run = promisify(execFile);
const source = process.env.DATABASE_URL;
if (!source) throw new Error("Falta DATABASE_URL");
const server = process.env.RESTORE_URL ?? source;
const copyName = `trilha_ensaio_${Date.now()}`;
const copy = new URL(server);
copy.pathname = `/${copyName}`;

// O endereço vai em variáveis, e não no comando: a lista de programas abertos mostraria a senha
function tool(name: string, address: string, args: string[]) {
  const { hostname, port, username, password, pathname, searchParams } = new URL(address);
  return run(join(process.env.PG_BIN ?? "", name), args, {
    env: {
      ...process.env,
      PGHOST: hostname,
      PGPORT: port || "5432",
      PGUSER: decodeURIComponent(username),
      PGPASSWORD: decodeURIComponent(password),
      PGDATABASE: pathname.slice(1),
      PGSSLMODE: searchParams.get("sslmode") ?? "prefer",
    },
  });
}

// Cada tabela com o número de linhas e um resumo do conteúdo, e as regras que o banco confere
async function describe(address: string): Promise<Map<string, string>> {
  const db = createDb(address);
  try {
    const found = new Map<string, string>();
    const tables = await db.$queryRaw<{ name: string }[]>`
      SELECT quote_ident(tablename) AS name FROM pg_tables WHERE schemaname = 'public' ORDER BY 1`;
    for (const { name } of tables) {
      const [row] = await db.$queryRawUnsafe<{ rows: number; content: string }[]>(
        `SELECT count(*)::int AS rows, coalesce(md5(string_agg(line, '' ORDER BY line)), '') AS content
         FROM (SELECT md5(t::text) AS line FROM ${name} t) lines`,
      );
      found.set(name, `${row!.rows} linhas, ${row!.content}`);
    }
    const [rules] = await db.$queryRaw<{ checks: number; triggers: number; indexes: number }[]>`
      SELECT
        (SELECT count(*)::int FROM pg_constraint WHERE connamespace = 'public'::regnamespace) AS checks,
        (SELECT count(*)::int FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid
          WHERE NOT t.tgisinternal AND c.relnamespace = 'public'::regnamespace) AS triggers,
        (SELECT count(*)::int FROM pg_indexes WHERE schemaname = 'public') AS indexes`;
    found.set("regras do banco", JSON.stringify(rules));
    return found;
  } finally {
    await db.$disconnect();
  }
}

async function timed<T>(label: string, work: () => Promise<T>): Promise<T> {
  const start = performance.now();
  const result = await work();
  console.log(`${label}: ${((performance.now() - start) / 1000).toFixed(1)} s`);
  return result;
}

const folder = await mkdtemp(join(tmpdir(), "trilha-ensaio-"));
const file = join(folder, "copia.dump");
const admin = createDb(server);
try {
  const before = await describe(source);
  await timed("Copiar", () =>
    tool("pg_dump", source, ["--format=custom", "--no-owner", "--no-acl", `--file=${file}`]),
  );
  console.log(`Tamanho do arquivo: ${((await stat(file)).size / 1024).toFixed(0)} KB`);
  await admin.$executeRawUnsafe(`CREATE DATABASE ${copyName}`);
  // O arquivo não leva os ajustes do banco. Sem isto, as datas voltariam no fuso do servidor
  await admin.$executeRawUnsafe(`ALTER DATABASE ${copyName} SET timezone TO 'UTC'`);
  await timed("Restaurar", () =>
    tool("pg_restore", copy.href, [
      "--no-owner",
      "--no-acl",
      "--exit-on-error",
      "--clean",
      "--if-exists",
      `--dbname=${copyName}`,
      file,
    ]),
  );
  const after = await describe(copy.href);
  const names = new Set([...before.keys(), ...after.keys()]);
  const different = [...names].filter((name) => before.get(name) !== after.get(name));
  for (const [name, content] of after) console.log(`  ${name}: ${content.replace(/, \w*$/, "")}`);
  if (different.length > 0) {
    // Em um banco em uso, alguém pode ter gravado algo entre a leitura e a cópia. Repita
    console.error(`❌ Não voltou igual: ${different.join(", ")}`);
    process.exitCode = 1;
  } else {
    console.log(`✅ As ${after.size - 1} tabelas e as regras voltaram iguais`);
  }
} finally {
  await admin.$executeRawUnsafe(`DROP DATABASE IF EXISTS ${copyName} WITH (FORCE)`);
  await admin.$disconnect();
  // O arquivo tem os dados de todos: nunca fica para trás
  await rm(folder, { recursive: true, force: true });
}
