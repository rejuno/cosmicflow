/*
 * A EQUIPE NO BANCO: convidar, reenviar o convite e mudar o acesso.
 */
import { Prisma } from "../generated/prisma/client.ts";
import type { InviteBody } from "../schemas/team.ts";
import { record } from "./audit.ts";
import { inTransaction, workspaceDb } from "./workspaces.ts";

const INVITE = "team_invite" as const;

export function findTeam(workspaceId: string, now: Date) {
  return workspaceDb(workspaceId).user.findMany({
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      active: true,
      emailVerified: true,
      _count: {
        select: {
          messages: { where: { kind: INVITE } },
          nights: { where: { status: "open", startsAt: { gt: now } } },
        },
      },
    },
    where: { role: { in: ["guide", "owner"] } },
    orderBy: { name: "asc" },
  });
}

// O e-mail é único no sistema inteiro. Quem decide é o índice do banco: null quando já tem dono
export async function createGuide(
  workspaceId: string,
  actorId: string,
  person: InviteBody,
): Promise<string | null> {
  try {
    return await inTransaction(workspaceId, async ({ db }) => {
      const { id } = await db.user.create({ data: { ...person, role: "guide" } });
      await db.message.create({ data: { kind: INVITE, userId: id } });
      await record(db, actorId, { kind: "guide_invited", details: { person: person.name } });
      return id;
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") return null;
    throw err;
  }
}

// Só para quem foi convidado e ainda não criou a senha
export async function inviteAgain(workspaceId: string, id: string): Promise<boolean> {
  const db = workspaceDb(workspaceId);
  const waiting = await db.user.findFirst({
    select: { id: true },
    where: {
      id,
      role: "guide",
      active: true,
      emailVerified: false,
      messages: { some: { kind: INVITE } },
    },
  });
  if (!waiting) return false;
  await db.message.create({ data: { kind: INVITE, userId: id } });
  return true;
}

export type AccessChange =
  { status: "not_found" } | { status: "has_nights"; nights: number } | { status: "done" };

// Trancar a pessoa: uma noite aberta agora para ela entra na conta, ou espera e vê que ela saiu
export function changeAccess(
  workspaceId: string,
  actorId: string,
  id: string,
  active: boolean,
): Promise<AccessChange> {
  return inTransaction(workspaceId, async ({ db, lockPerson }): Promise<AccessChange> => {
    await lockPerson(id);
    const person = await db.user.findFirst({
      select: { name: true, active: true },
      where: { id, role: "guide" },
    });
    if (!person) return { status: "not_found" };
    if (person.active === active) return { status: "done" };
    if (!active) {
      const nights = await db.night.count({
        where: { guideId: id, status: "open", startsAt: { gt: new Date() } },
      });
      if (nights > 0) return { status: "has_nights", nights };
    }
    // Sem as sessões, devolver o acesso depois não reabre um navegador antigo
    await db.user.update({ where: { id }, data: { active, sessions: { deleteMany: {} } } });
    const kind = active ? "access_restored" : "access_removed";
    await record(db, actorId, { kind, details: { person: person.name } });
    return { status: "done" };
  });
}
