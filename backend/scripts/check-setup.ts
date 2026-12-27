/*
 * CONFERE A CONFIGURAÇÃO. Rode com: npm run check
 * Diz o que falta e como resolver. Nunca mostra o valor de uma chave ou senha.
 */
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { errorMessage } from "../src/lib/errors.ts";

export interface Check {
  status: "ok" | "optional" | "error";
  text: string;
}

const ROOT = join(import.meta.dirname, "..");

const ok = (text: string): Check => ({ status: "ok", text });
const optional = (text: string): Check => ({ status: "optional", text });
const error = (text: string): Check => ({ status: "error", text });

export function checkVariables(env: NodeJS.ProcessEnv): Check[] {
  return [
    checkDatabaseUrl(env.DATABASE_URL),
    checkAstronomyKey(env.ASTRONOMY_API_KEY),
    checkTranslateUrl(env.TRANSLATE_SCRIPT_URL),
    env.ALLOWED_ORIGINS
      ? ok("ALLOWED_ORIGINS: preenchida")
      : error("ALLOWED_ORIGINS: falta. Copie a linha do .env.example"),
    checkAuthSecret(env.BETTER_AUTH_SECRET),
    checkMailpit(env.MAILPIT_URL),
    checkJobSecret(env.JOB_SECRET),
  ];
}

function checkDatabaseUrl(value?: string): Check {
  if (!value) return error("DATABASE_URL: falta. Copie a linha do .env.example");
  if (!/^postgres(ql)?:$/.test(URL.parse(value)?.protocol ?? "")) {
    return error("DATABASE_URL: o endereço precisa começar com postgresql://");
  }
  if (value.includes("-pooler.")) {
    return error('DATABASE_URL: no Neon, desligue "Connection pooling" e copie de novo');
  }
  return ok("DATABASE_URL: preenchida");
}

function checkAstronomyKey(value?: string): Check {
  if (!value) return optional("ASTRONOMY_API_KEY: sem ela, o mapa das estrelas não aparece");
  return value.startsWith("Basic ")
    ? ok("ASTRONOMY_API_KEY: preenchida")
    : error('ASTRONOMY_API_KEY: precisa começar com "Basic " e um espaço');
}

function checkTranslateUrl(value?: string): Check {
  if (!value) return optional("TRANSLATE_SCRIPT_URL: sem ela, os textos ficam em inglês");
  return value.startsWith("https://") && value.endsWith("/exec")
    ? ok("TRANSLATE_SCRIPT_URL: preenchida")
    : error("TRANSLATE_SCRIPT_URL: precisa começar com https:// e terminar em /exec");
}

function checkAuthSecret(value?: string): Check {
  if (!value) return error("BETTER_AUTH_SECRET: falta. O .env.example mostra como criar a sua");
  return value.length >= 32
    ? ok("BETTER_AUTH_SECRET: preenchida")
    : error("BETTER_AUTH_SECRET: precisa ter 32 caracteres ou mais");
}

function checkMailpit(value?: string): Check {
  if (!value) return optional("MAILPIT_URL: sem ela, os e-mails só aparecem na conta, no site");
  return /^https?:$/.test(URL.parse(value)?.protocol ?? "")
    ? ok("MAILPIT_URL: preenchida")
    : error("MAILPIT_URL: o endereço precisa começar com http://");
}

function checkJobSecret(value?: string): Check {
  if (!value) return optional("JOB_SECRET: sem ela, só a dona confere o céu, pela tela");
  return value.length >= 32
    ? ok("JOB_SECRET: preenchida")
    : error("JOB_SECRET: precisa ter 32 caracteres ou mais");
}

// O que cada erro do banco quer dizer, sem repetir a mensagem original
export function explainDbError(err: unknown): string {
  const message = errorMessage(err);
  if (/authentication failed/i.test(message)) return "o usuário ou a senha não conferem";
  if (/does not exist/i.test(message)) return "o banco com esse nome não existe";
  return "não respondeu. No seu computador, abra o Docker Desktop e rode: npm run db:up";
}

async function checkDatabase(url: string): Promise<Check> {
  if (!existsSync(join(ROOT, "src/generated/prisma/client.ts"))) {
    return error("Banco: falta preparar. Rode: npm run db:setup");
  }
  // Só agora: este arquivo precisa funcionar mesmo antes do "npm install"
  const { createDb } = await import("../src/lib/db.ts");
  const db = createDb(url);
  try {
    const [table] = await db.$queryRaw<{ exists: boolean }[]>`
      SELECT to_regclass('_prisma_migrations') IS NOT NULL AS "exists"`;
    if (!table?.exists) return error("Banco: ligado, mas sem tabelas. Rode: npm run db:setup");

    const applied = await db.$queryRaw<{ name: string }[]>`
      SELECT migration_name AS name FROM _prisma_migrations WHERE finished_at IS NOT NULL`;
    const names = new Set(applied.map((m) => m.name));
    const missing = readdirSync(join(ROOT, "prisma/migrations"), { withFileTypes: true }).filter(
      (entry) => entry.isDirectory() && !names.has(entry.name),
    );
    if (missing.length > 0) return error("Banco: desatualizado. Rode: npm run db:setup");

    const tours = await db.tour.count();
    return tours > 0
      ? ok(`Banco: ligado, com ${tours} passeios`)
      : error("Banco: sem os dados de exemplo. Rode: npm run db:setup");
  } catch (err) {
    return error(`Banco: ${explainDbError(err)}`);
  } finally {
    await db.$disconnect();
  }
}

async function run(): Promise<Check[]> {
  const major = Number(process.versions.node.split(".")[0]);
  const checks = [
    major === 24
      ? ok(`Node.js ${process.versions.node}`)
      : error(`Node.js ${process.versions.node}: o projeto usa a versão 24`),
  ];

  if (!existsSync(join(ROOT, "node_modules"))) {
    return [...checks, error("Bibliotecas: faltam. Rode: npm install")];
  }
  if (!existsSync(join(ROOT, ".env"))) {
    return [...checks, error("backend/.env: falta. Rode: cp .env.example .env")];
  }
  process.loadEnvFile(join(ROOT, ".env"));

  const variables = checkVariables(process.env);
  checks.push(...variables);
  if (process.env.DATABASE_URL && variables[0]?.status === "ok") {
    checks.push(await checkDatabase(process.env.DATABASE_URL));
  }
  checks.push(
    existsSync(join(ROOT, "../frontend/.env"))
      ? ok("frontend/.env: existe")
      : error("frontend/.env: falta. Na pasta frontend, rode: cp .env.example .env"),
  );
  return checks;
}

if (import.meta.main) {
  const icons = { ok: "✅", optional: "➖", error: "❌" };
  const checks = await run();
  for (const { status, text } of checks) console.log(`${icons[status]} ${text}`);

  const errors = checks.filter((c) => c.status === "error").length;
  console.log(errors ? `\nFalta resolver: ${errors}` : "\nTudo pronto!");
  if (errors) process.exitCode = 1;
}
