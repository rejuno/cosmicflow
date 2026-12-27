/*
 * AS CÓPIAS DOS DADOS: a principal e uma por visitante da demonstração.
 * O filtro por cópia fica só aqui. Quem consulta passeio, noite ou pessoa usa workspaceDb().
 */
import { randomUUID } from "node:crypto";
import { getDb, type Db } from "./db.ts";

// Criada pela migração. É também o padrão da coluna workspace_id
export const MAIN_WORKSPACE = "00000000-0000-4000-8000-000000000001";

const DEMO_HOURS = 24;

// Só as tabelas que têm a etiqueta. As outras, e o SQL escrito à mão, ficam de fora de propósito
export type WorkspaceDb = Pick<
  Db,
  | "user"
  | "tour"
  | "night"
  | "booking"
  | "traveler"
  | "message"
  | "auditLog"
  | "payment"
  | "rescheduleLink"
  | "skyAlert"
  | "skyWatch"
  | "nightReport"
  | "prepItem"
  | "dayOff"
  | "swapRequest"
>;

const FILTERED = new Set([
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "findUnique",
  "findUniqueOrThrow",
  "count",
  "update",
  "updateMany",
  "delete",
  "deleteMany",
]);

export function forWorkspace(db: Db, workspaceId: string): WorkspaceDb {
  return db.$extends({
    query: {
      $allModels: {
        $allOperations({ model, operation, args, query }) {
          const input = args as { where?: object; data?: object | object[] };
          // A etiqueta vem por último: ninguém consegue trocar a cópia pelos argumentos
          if (FILTERED.has(operation)) {
            return query({ ...input, where: { ...input.where, workspaceId } } as typeof args);
          }
          if (operation === "create" || operation === "createMany") {
            const label = (row: object) => ({ ...row, workspaceId });
            const data = Array.isArray(input.data)
              ? input.data.map(label)
              : label(input.data ?? {});
            return query({ ...input, data } as typeof args);
          }
          // Negar é melhor do que esquecer o filtro em uma operação nova
          throw new Error(`${model}.${operation} ainda não sabe separar as cópias`);
        },
      },
    },
  }) as unknown as WorkspaceDb;
}

export interface WorkspaceTransaction {
  db: WorkspaceDb;
  lockNight: (id: string) => Promise<void>;
  lockNights: (ids: string[]) => Promise<void>;
  lockTour: (slug: string) => Promise<void>;
  lockPerson: (id: string) => Promise<void>;
  /** Guarda o limite novo do alerta e devolve o anterior */
  swapAlertLimit: (limit: number) => Promise<number>;
}

// Tudo ou nada: se algo falhar no meio, nenhuma linha fica gravada
export function inTransaction<T>(
  workspaceId: string,
  run: (tx: WorkspaceTransaction) => Promise<T>,
): Promise<T> {
  const scoped = workspaceDb(workspaceId) as Db;
  return scoped.$transaction(
    (db) => {
      // Quem tranca a noite primeiro passa. Os outros esperam aqui até a transação dele terminar.
      // SQL escrito à mão não passa pelo filtro: a cópia vai no WHERE
      const lockNight = async (id: string) => {
        await db.$queryRaw`SELECT id FROM nights WHERE id = ${id}::uuid AND workspace_id = ${workspaceId}::uuid FOR UPDATE`;
      };
      // Sempre na ordem do id: dois pedidos com as mesmas noites não ficam um esperando o outro
      const lockNights = async (ids: string[]) => {
        for (const id of [...new Set(ids)].sort()) await lockNight(id);
      };
      const lockTour = async (slug: string) => {
        await db.$queryRaw`SELECT id FROM tours WHERE slug = ${slug} AND workspace_id = ${workspaceId}::uuid FOR UPDATE`;
      };
      // Quem já trancou a noite pode trancar a pessoa depois, nunca o contrário: as duas ordens
      // juntas deixariam um pedido esperando o outro para sempre
      const lockPerson = async (id: string) => {
        await db.$queryRaw`SELECT id FROM users WHERE id = ${id}::uuid AND workspace_id = ${workspaceId}::uuid FOR UPDATE`;
      };
      // A linha da cópia não tem a etiqueta: ela é a própria cópia
      const swapAlertLimit = async (limit: number) => {
        const [row] = await db.$queryRaw<{ before: number }[]>`
          SELECT alert_below::float8 AS before FROM workspaces WHERE id = ${workspaceId}::uuid FOR UPDATE`;
        if (!row) throw new Error("A cópia não existe mais");
        await db.$executeRaw`UPDATE workspaces SET alert_below = ${limit}::float8 WHERE id = ${workspaceId}::uuid`;
        return row.before;
      };
      return run({ db, lockNight, lockNights, lockTour, lockPerson, swapAlertLimit });
    },
    { maxWait: 10_000, timeout: 10_000 },
  );
}

export const workspaceDb = (workspaceId: string) => forWorkspace(getDb(), workspaceId);

/* O VIGIA DO CÉU guarda na linha da cópia o limite do alerta e a última verificação */

export async function readSkySettings(id: string) {
  const row = await getDb().workspace.findUniqueOrThrow({
    where: { id },
    select: { alertBelow: true, skyCheckedAt: true },
  });
  return { limit: Number(row.alertBelow), checkedAt: row.skyCheckedAt };
}

export async function markSkyChecked(id: string, now: Date): Promise<void> {
  await getDb().workspace.updateMany({ where: { id }, data: { skyCheckedAt: now } });
}

export interface Demo {
  id: string;
  expiresAt: Date;
}

// Só uma demonstração que ainda vale. A principal nunca sai daqui
export async function findDemo(id: string, db = getDb(), now = new Date()): Promise<Demo | null> {
  const demo = await db.workspace.findFirst({ where: { id, expiresAt: { gt: now } } });
  return demo?.expiresAt ? { id: demo.id, expiresAt: demo.expiresAt } : null;
}

// Apaga as vencidas, com tudo o que é delas, e diz quantas continuam abertas
export async function clearOldDemos(db: Db, now: Date): Promise<number> {
  await db.workspace.deleteMany({ where: { expiresAt: { lte: now } } });
  return db.workspace.count({ where: { expiresAt: { not: null } } });
}

export async function createDemo(db: Db, now: Date): Promise<Demo> {
  const demo = {
    id: randomUUID(),
    expiresAt: new Date(now.getTime() + DEMO_HOURS * 60 * 60 * 1000),
  };
  await db.workspace.create({ data: demo });
  return demo;
}
