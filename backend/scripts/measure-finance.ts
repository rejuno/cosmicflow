/*
 * MEDE O FINANCEIRO COM 100 MIL RESERVAS (decisão 0023). Rode com: npm run measure
 * Usa um banco só dele, que precisa terminar em _bench. Todas as pessoas são inventadas.
 * Crie o banco e as tabelas antes:
 *   DATABASE_URL=postgresql://.../trilha_bench npx prisma migrate deploy
 */
import "dotenv/config";
import { seed } from "../prisma/seed.ts";
import { agencyToday } from "../src/domain/agencyDay.ts";
import { countToCheck } from "../src/lib/desk.ts";
import { createDb } from "../src/lib/db.ts";
import { MAIN_WORKSPACE } from "../src/lib/workspaces.ts";
import { getFinance } from "../src/services/finance.ts";

const url =
  process.env.BENCH_DATABASE_URL ?? "postgresql://trilha:trilha@localhost:5432/trilha_bench";
if (!new URL(url).pathname.endsWith("_bench"))
  throw new Error("O banco precisa terminar em _bench");
process.env.DATABASE_URL = url; // as funções do servidor usam o mesmo banco

const BOOKINGS = 100_000;
const PER_NIGHT = 8;
const TOURS = 3;
const DAYS = Math.ceil(BOOKINGS / PER_NIGHT / TOURS); // uns 11 anos de agência
const RUNS = 21;

const db = createDb(url);

// De cada 200 reservas que passaram: 179 pagas, 10 canceladas, 10 faltas e 1 a conferir
async function fill(): Promise<void> {
  await seed(db);
  const today = agencyToday(new Date()); // current_date seguiria o fuso da conexão
  await db.$executeRaw`
    INSERT INTO users (name, email, role)
    SELECT 'Pessoa ' || i, 'pessoa' || i || '@exemplo.com', 'customer' FROM generate_series(1, 2000) i`;
  await db.$executeRaw`
    WITH t AS (SELECT id, row_number() OVER (ORDER BY slug) AS i FROM tours),
         g AS (SELECT id, row_number() OVER (ORDER BY email) AS i FROM users WHERE role <> 'customer')
    INSERT INTO nights (tour_id, guide_id, night_date, starts_at, seats)
    SELECT t.id, g.id, day::date, (day::date + time '20:30') AT TIME ZONE 'America/Sao_Paulo', 30
      FROM generate_series(${today}::date - ${DAYS}::int, ${today}::date - 1, '1 day') day
      CROSS JOIN t JOIN g ON g.i = t.i`;
  await db.$executeRaw`
    WITH c AS (SELECT id, row_number() OVER (ORDER BY email) - 1 AS i FROM users WHERE role = 'customer'),
         n AS (SELECT id, starts_at, row_number() OVER (ORDER BY night_date, tour_id) - 1 AS i
                 FROM nights WHERE starts_at < now()),
         rows AS (SELECT n.id, n.starts_at, n.i * ${PER_NIGHT}::int + seat AS x
                    FROM n CROSS JOIN generate_series(0, ${PER_NIGHT - 1}::int) seat)
    INSERT INTO bookings (night_id, customer_id, people, unit_price_cents, idempotency_key, created_at,
                          attendance, status, cancelled_at, cancel_reason)
    SELECT rows.id, c.id, 1 + x % 4, 12000 + (x % 3) * 3000, gen_random_uuid(),
           rows.starts_at - interval '10 days',
           CASE WHEN x % 20 = 1 OR x % 200 = 0 THEN NULL WHEN x % 20 = 2 THEN 'missed' ELSE 'came' END::attendance,
           CASE WHEN x % 20 = 1 THEN 'cancelled' ELSE 'confirmed' END::booking_status,
           CASE WHEN x % 20 = 1 THEN rows.starts_at - interval '5 days' END,
           CASE WHEN x % 20 = 1 THEN 'agency' END::cancel_reason
      FROM rows JOIN c ON c.i = x % 2000`;
  await db.$executeRaw`
    INSERT INTO payments (booking_id, amount_cents, method, received_by, created_at)
    SELECT b.id, b.people * b.unit_price_cents,
           (ARRAY['pix', 'card', 'cash'])[1 + b.people % 3]::payment_method, n.guide_id, n.starts_at
      FROM bookings b JOIN nights n ON n.id = b.night_id
     WHERE b.attendance = 'came'`;
  // Arruma o espaço que o gatilho deixou e conta as linhas, para o banco escolher bem o caminho
  for (const table of ["bookings", "payments", "nights"]) {
    await db.$executeRawUnsafe(`VACUUM FULL ANALYZE ${table}`);
  }
}

// O tempo do meio de várias vezes: uma lenta, por acaso, não muda o resultado
async function measure(name: string, run: () => Promise<unknown>): Promise<void> {
  await run(); // a primeira só esquenta
  const times = [];
  for (let i = 0; i < RUNS; i++) {
    const start = performance.now();
    await run();
    times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  console.log(`${name.padEnd(46)} ${times[(RUNS - 1) / 2]!.toFixed(1).padStart(6)} ms`);
}

// Como era antes da marca "paid": procurar um pagamento para cada reserva da história
const countBefore = (now: Date) => db.$queryRaw`
  SELECT count(*)::int AS count FROM bookings b JOIN nights n ON n.id = b.night_id
   WHERE b.workspace_id = ${MAIN_WORKSPACE}::uuid AND b.status = 'confirmed' AND n.starts_at <= ${now}
     AND (b.attendance IS NULL OR b.attendance = 'came')
     AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.booking_id = b.id AND p.undone_at IS NULL)`;

if ((await db.booking.count()) < BOOKINGS) await fill();
const now = new Date();
const [before] = (await countBefore(now)) as { count: number }[];
const after = await countToCheck(MAIN_WORKSPACE, now);
if (before?.count !== after) throw new Error("As duas contas não deram o mesmo resultado");

console.log(
  `${await db.booking.count()} reservas, ${after} a conferir. Tempo do meio de ${RUNS} vezes:`,
);
await measure("Reservas a conferir, antes", () => countBefore(now));
await measure("Reservas a conferir, com a marca e o índice", () =>
  countToCheck(MAIN_WORKSPACE, now),
);
await measure("Financeiro de 60 dias, a resposta inteira", () =>
  getFinance(MAIN_WORKSPACE, "last_60_days"),
);
process.exit(0); // as conexões com o banco fecham junto
