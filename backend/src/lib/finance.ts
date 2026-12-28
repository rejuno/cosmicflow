/*
 * O FINANCEIRO, em SQL: o banco soma, e o servidor só mostra.
 * O SQL escrito à mão não passa pelo filtro das cópias (lib/workspaces.ts): toda consulta daqui
 * começa em nights, com workspace_id no WHERE, e cada JOIN leva a cópia junto.
 */
import type { Money, Range } from "../domain/finance.ts";
import { Prisma } from "../generated/prisma/client.ts";
import type { PaymentMethod } from "../generated/prisma/enums.ts";
import { getDb } from "./db.ts";

/*
 * A regra de cada reserva, em um lugar só. Um pagamento desfeito não conta.
 *   recebido:   tem pagamento
 *   a conferir: o passeio começou, e ninguém disse se a pessoa pagou ou faltou
 *   previsto:   o passeio ainda vai acontecer, e a reserva ocupa vaga
 * Quem faltou, cancelou ou ainda escolhe a data não entra em nenhum dos três.
 */
export const linesSql = (workspaceId: string, { from, to }: Range, now: Date) => Prisma.sql`
  SELECT n.id AS night_id, n.night_date, n.tour_id, b.id AS booking_id, b.people, b.status,
         b.attendance, p.method, COALESCE(p.amount_cents, 0) AS received,
         CASE WHEN p.id IS NULL AND b.attendance IS DISTINCT FROM 'missed'
                AND b.status = 'confirmed' AND n.starts_at <= ${now}
              THEN b.people * b.unit_price_cents ELSE 0 END AS to_check,
         CASE WHEN p.id IS NULL AND b.attendance IS DISTINCT FROM 'missed'
                AND b.status IN ('confirmed', 'awaiting_customer') AND n.starts_at > ${now}
              THEN b.people * b.unit_price_cents ELSE 0 END AS forecast
    FROM nights n
    JOIN bookings b ON b.workspace_id = n.workspace_id AND b.night_id = n.id
    LEFT JOIN payments p
      ON p.workspace_id = b.workspace_id AND p.booking_id = b.id AND p.undone_at IS NULL
   WHERE n.workspace_id = ${workspaceId}::uuid
     AND n.night_date BETWEEN ${from}::date AND ${to}::date`;

// float8 guarda centavos exatos até 90 trilhões de reais. Sem isto, viria um BigInt
const SUMS = Prisma.sql`
  COALESCE(SUM(received), 0)::float8 AS "receivedCents",
  COALESCE(SUM(to_check), 0)::float8 AS "toCheckCents",
  COALESCE(SUM(forecast), 0)::float8 AS "forecastCents"`;

interface TotalRow extends Money {
  level: "all" | "tour" | "method";
  tourId: string | null;
  method: PaymentMethod | null;
  bookings: number;
  payments: number;
  toCheck: number;
  cancelled: number;
  people: number;
  missed: number;
}

// GROUPING SETS: o total, cada passeio e cada forma saem da mesma leitura. Não têm como discordar
const totalsSql = (workspaceId: string, range: Range, now: Date) => Prisma.sql`
  WITH lines AS (${linesSql(workspaceId, range, now)})
  SELECT CASE WHEN GROUPING(tour_id) = 0 THEN 'tour'
              WHEN GROUPING(method) = 0 THEN 'method' ELSE 'all' END AS level,
         tour_id AS "tourId", method, ${SUMS},
         COUNT(booking_id)::int AS bookings,
         COUNT(*) FILTER (WHERE received > 0)::int AS payments,
         COUNT(*) FILTER (WHERE to_check > 0)::int AS "toCheck",
         COUNT(*) FILTER (WHERE status = 'cancelled')::int AS cancelled,
         COALESCE(SUM(people) FILTER (
           WHERE status IN ('confirmed', 'awaiting_customer')), 0)::int AS people,
         COALESCE(SUM(people) FILTER (WHERE attendance = 'missed'), 0)::int AS missed
    FROM lines
   GROUP BY GROUPING SETS ((), (tour_id), (method))`;

interface TourRow {
  id: string;
  slug: string;
  name: string;
  nights: number;
  cancelledNights: number;
}

// À parte: uma noite sem reservas também conta, e um passeio sem noites aparece com zero
const toursSql = (workspaceId: string, { from, to }: Range) => Prisma.sql`
  SELECT t.id, t.slug, t.name,
         COUNT(n.id) FILTER (WHERE n.status = 'open')::int AS nights,
         COUNT(n.id) FILTER (WHERE n.status = 'cancelled')::int AS "cancelledNights"
    FROM tours t
    LEFT JOIN nights n
      ON n.workspace_id = t.workspace_id AND n.tour_id = t.id
     AND n.night_date BETWEEN ${from}::date AND ${to}::date
   WHERE t.workspace_id = ${workspaceId}::uuid
   GROUP BY t.id
   ORDER BY t.name`;

const weeksSql = (workspaceId: string, range: Range, now: Date) => Prisma.sql`
  WITH lines AS (${linesSql(workspaceId, range, now)})
  SELECT to_char(date_trunc('week', night_date), 'YYYY-MM-DD') AS "from", ${SUMS}
    FROM lines
   GROUP BY 1
   ORDER BY 1`;

interface FinanceQuestion {
  workspaceId: string;
  period: Range;
  weeks: Range;
  now: Date;
}

export async function readFinance({ workspaceId, period, weeks, now }: FinanceQuestion) {
  const db = getDb();
  // As três leem o banco no mesmo instante: um pagamento no meio não faz o gráfico discordar do total
  const [totals, tours, byWeek] = await db.$transaction(
    [
      db.$queryRaw<TotalRow[]>(totalsSql(workspaceId, period, now)),
      db.$queryRaw<TourRow[]>(toursSql(workspaceId, period)),
      db.$queryRaw<(Money & { from: string })[]>(weeksSql(workspaceId, weeks, now)),
    ],
    { isolationLevel: "RepeatableRead" },
  );
  return { totals, tours, byWeek };
}

export interface NightMoney extends Money {
  date: string;
  startsAt: Date;
  tour: string;
  guide: string;
  people: number;
}

// Para a planilha: uma linha por noite aberta, também as que ninguém reservou
export const readNightsMoney = (workspaceId: string, range: Range, now: Date) =>
  getDb().$queryRaw<NightMoney[]>`
  WITH lines AS (${linesSql(workspaceId, range, now)})
  SELECT to_char(n.night_date, 'YYYY-MM-DD') AS date, n.starts_at AS "startsAt",
         t.name AS tour, u.name AS guide, ${SUMS},
         COALESCE(SUM(l.people) FILTER (
           WHERE l.status IN ('confirmed', 'awaiting_customer')), 0)::int AS people
    FROM nights n
    JOIN tours t ON t.workspace_id = n.workspace_id AND t.id = n.tour_id
    JOIN users u ON u.workspace_id = n.workspace_id AND u.id = n.guide_id
    LEFT JOIN lines l ON l.night_id = n.id
   WHERE n.workspace_id = ${workspaceId}::uuid AND n.status = 'open'
     AND n.night_date BETWEEN ${range.from}::date AND ${range.to}::date
   GROUP BY n.id, t.id, u.id
   ORDER BY n.starts_at, n.id`;
