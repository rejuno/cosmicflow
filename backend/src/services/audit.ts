// SERVIÇO DO REGISTRO: quem da equipe mudou o quê, do mais novo para o mais antigo
import { describeEvent, type AuditEvent } from "../domain/audit.ts";
import { findActivities } from "../lib/audit.ts";
import type { ActivityList, ActivitiesQuery } from "../schemas/team.ts";

export async function listActivities(
  workspaceId: string,
  { page, pageSize }: ActivitiesQuery,
): Promise<ActivityList> {
  const { rows, total } = await findActivities(workspaceId, (page - 1) * pageSize, pageSize);
  const data = rows.map(({ id, kind, details, createdAt, actor }) => ({
    id,
    date: createdAt.toISOString(),
    person: actor.name,
    // Só record() escreve nesta tabela, e com o formato conferido pelo TypeScript
    text: describeEvent({ kind, details } as unknown as AuditEvent),
  }));
  return { data, page, pageSize, total };
}
