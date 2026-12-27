/*
 * A CAIXA DE SAÍDA NO BANCO (decisão 0014)
 * O carteiro atende todas as cópias, por isso recebe o banco sem o filtro.
 */
import type { MessageStatus } from "../generated/prisma/enums.ts";
import type { Db } from "./db.ts";
import { FIVE_MINUTES } from "./time.ts";
import { MAIN_WORKSPACE, workspaceDb } from "./workspaces.ts";

const BATCH = 10;

// Reserva as que estão na hora por 5 minutos. SKIP LOCKED: se houver dois servidores no ar,
// como durante uma publicação, um não pega a mensagem do outro. Se o servidor cair no meio,
// o prazo vence e a mensagem volta para a fila
export async function claimMessages(db: Db, now: Date): Promise<string[]> {
  const until = new Date(now.getTime() + FIVE_MINUTES);
  const rows = await db.$queryRaw<{ id: string }[]>`
    UPDATE messages SET attempts = attempts + 1, next_attempt_at = ${until}
    WHERE id IN (
      SELECT id FROM messages
      WHERE status = 'pending' AND next_attempt_at <= ${now}
      ORDER BY next_attempt_at LIMIT ${BATCH}
      FOR UPDATE SKIP LOCKED
    )
    RETURNING id`;
  return rows.map(({ id }) => id);
}

const NIGHT = {
  select: {
    startsAt: true,
    guide: { select: { name: true } },
    tour: { select: { name: true, place: { select: { name: true } } } },
  },
} as const;

const SKY_NIGHT = {
  select: {
    id: true,
    guideId: true,
    status: true,
    nightDate: true,
    startsAt: true,
    tour: { select: { slug: true, name: true } },
  },
} as const;

const MESSAGE = {
  id: true,
  kind: true,
  status: true,
  attempts: true,
  workspaceId: true,
  createdAt: true,
  finishedAt: true,
  user: {
    select: { id: true, name: true, email: true, active: true, emailVerified: true, role: true },
  },
  alert: { select: { score: true, people: true, night: SKY_NIGHT } },
  night: SKY_NIGHT,
  swap: {
    select: { reason: true, closedAt: true, guide: { select: { name: true } }, night: SKY_NIGHT },
  },
  watch: { select: { scoreBefore: true, scoreAfter: true, night: SKY_NIGHT } },
  booking: {
    select: {
      id: true,
      status: true,
      people: true,
      unitPriceCents: true,
      night: NIGHT,
      links: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          createdAt: true,
          expiresAt: true,
          outcome: true,
          fromNight: { select: { ...NIGHT.select, cancelReason: true } },
          toNight: NIGHT,
        },
      },
    },
  },
} as const;

// O e-mail e os dados são lidos na hora do envio: se algo mudou, sai o que vale agora
export const readMessage = (db: Db, id: string) =>
  db.message.findUnique({ where: { id }, select: MESSAGE });
export type MessageRow = NonNullable<Awaited<ReturnType<typeof readMessage>>>;

// O e-mail existe ou não, é sempre uma consulta só: o tempo da resposta não conta quem é cliente
export async function askPasswordReset(db: Db, email: string): Promise<void> {
  await db.$executeRaw`
    INSERT INTO messages (kind, user_id, workspace_id)
    SELECT 'password_reset', id, workspace_id FROM users
    WHERE email = ${email} AND active AND workspace_id = ${MAIN_WORKSPACE}::uuid`;
}

// updateMany não reclama se a cópia de demonstração se apagou no meio do caminho
export async function finishMessage(
  db: Db,
  id: string,
  status: Exclude<MessageStatus, "pending">,
  now: Date,
): Promise<void> {
  await db.message.updateMany({ where: { id }, data: { status, finishedAt: now } });
}

export async function postponeMessage(db: Db, id: string, nextAttemptAt: Date): Promise<void> {
  await db.message.updateMany({ where: { id }, data: { nextAttemptAt } });
}

export async function nextDelivery(db: Db): Promise<Date | null> {
  const next = await db.message.findFirst({
    where: { status: "pending" },
    orderBy: { nextAttemptAt: "asc" },
    select: { nextAttemptAt: true },
  });
  return next?.nextAttemptAt ?? null;
}

// As de reserva e do céu de uma pessoa, da mais nova para a mais antiga. As da conta ficam de
// fora: quem achasse um computador aberto não pode ler ali um link de trocar a senha
export const findMessages = (workspaceId: string, userId: string) =>
  workspaceDb(workspaceId).message.findMany({
    where: { userId, OR: [{ bookingId: { not: null } }, { watchId: { not: null } }] },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: MESSAGE,
  });
