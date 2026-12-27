/*
 * O REGISTRO NO BANCO. record() recebe o db da transação da mudança: ou ficam as duas, ou nenhuma.
 */
import type { AuditEvent } from "../domain/audit.ts";
import { workspaceDb, type WorkspaceDb } from "./workspaces.ts";

export async function record(
  db: WorkspaceDb,
  actorId: string,
  { kind, details }: AuditEvent,
): Promise<void> {
  await db.auditLog.create({ data: { actorId, kind, details: { ...details } as object } });
}

export async function findActivities(workspaceId: string, skip: number, take: number) {
  const db = workspaceDb(workspaceId);
  const [rows, total] = await Promise.all([
    db.auditLog.findMany({
      select: {
        id: true,
        kind: true,
        details: true,
        createdAt: true,
        actor: { select: { name: true } },
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip,
      take,
    }),
    db.auditLog.count(),
  ]);
  return { rows, total };
}
