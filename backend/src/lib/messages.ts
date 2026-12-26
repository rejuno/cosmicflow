/*
 * A CAIXA DE SAÍDA NO BANCO (decisão 0014)
 * O carteiro atende todas as cópias, por isso usa o banco sem o filtro. Só ele lê daqui.
 */
import type { MessageStatus } from "../generated/prisma/enums.ts";
import type { Db } from "./db.ts";
import { FIVE_MINUTES } from "./time.ts";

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

// O e-mail e os dados são lidos na hora do envio: se algo mudou, sai o que vale agora
export const readMessage = (db: Db, id: string) =>
  db.message.findUnique({
    where: { id },
    select: {
      id: true,
      kind: true,
      attempts: true,
      workspaceId: true,
      user: { select: { name: true, email: true } },
      booking: {
        select: {
          id: true,
          status: true,
          people: true,
          unitPriceCents: true,
          night: {
            select: {
              startsAt: true,
              guide: { select: { name: true } },
              tour: { select: { name: true, place: { select: { name: true } } } },
            },
          },
        },
      },
    },
  });
export type MessageRow = NonNullable<Awaited<ReturnType<typeof readMessage>>>;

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
