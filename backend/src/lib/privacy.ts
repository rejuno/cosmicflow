/*
 * OS DADOS DE UMA PESSOA NO BANCO: ler tudo, corrigir, apagar, e a limpeza pelo prazo.
 */
import { addDays, agencyToday } from "../domain/agencyDay.ts";
import { erasedPerson, KEEP, stillAhead } from "../domain/privacy.ts";
import type { ProfileBody } from "../schemas/privacy.ts";
import { getDb, type Db } from "./db.ts";
import { inTransaction, MAIN_WORKSPACE, workspaceDb } from "./workspaces.ts";

const PROFILE = {
  name: true,
  email: true,
  phone: true,
  birthDate: true,
  city: true,
  emergencyContactName: true,
  emergencyContactPhone: true,
  notifyByEmail: true,
  notifyByWhatsapp: true,
} as const;

export const findProfile = (workspaceId: string, id: string) =>
  workspaceDb(workspaceId).user.findFirstOrThrow({ where: { id }, select: PROFILE });

export const saveProfile = (
  workspaceId: string,
  id: string,
  { birthDate, ...profile }: ProfileBody,
) =>
  workspaceDb(workspaceId).user.update({
    where: { id },
    data: { ...profile, birthDate: birthDate ? new Date(birthDate) : null },
    select: PROFILE,
  });

const NIGHT = { select: { nightDate: true, tour: { select: { name: true } } } } as const;

// Tudo o que está ligado à pessoa. O hash da senha e os segredos do login ficam de fora: não
// servem para ela, e quem achasse o arquivo poderia tentar descobrir a senha
export const findEverything = (workspaceId: string, id: string) =>
  workspaceDb(workspaceId).user.findFirstOrThrow({
    where: { id },
    select: {
      ...PROFILE,
      role: true,
      createdAt: true,
      termsAcceptedAt: true,
      emailVerified: true,
      sessions: { select: { createdAt: true, userAgent: true }, orderBy: { createdAt: "desc" } },
      bookings: {
        select: {
          id: true,
          createdAt: true,
          status: true,
          people: true,
          unitPriceCents: true,
          guideNote: true,
          attendance: true,
          night: NIGHT,
          travelers: { select: { name: true }, orderBy: { position: "asc" } },
          payments: {
            select: { createdAt: true, amountCents: true, method: true, undoneAt: true },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { createdAt: "desc" },
      },
      watches: { select: { createdAt: true, night: NIGHT }, orderBy: { createdAt: "desc" } },
      messages: { select: { createdAt: true, kind: true }, orderBy: { createdAt: "desc" } },
      daysOff: { select: { date: true }, orderBy: { date: "desc" } },
      swaps: {
        select: { createdAt: true, reason: true, night: NIGHT },
        orderBy: { createdAt: "desc" },
      },
      reports: {
        select: { createdAt: true, seen: true, issue: true, night: NIGHT },
        orderBy: { createdAt: "desc" },
      },
    },
  });
export type Everything = Awaited<ReturnType<typeof findEverything>>;

// false: há uma viagem pela frente. A reserva e o pagamento antigos ficam, sem dizer de quem eram
export async function erasePerson(workspaceId: string, id: string, now: Date): Promise<boolean> {
  const booked = await workspaceDb(workspaceId).booking.findMany({
    where: { customerId: id },
    select: { nightId: true },
  });
  const erased = await inTransaction(workspaceId, async ({ db, lockNights, lockPerson }) => {
    // Primeiro as noites, como em todo o sistema. Depois a pessoa: uma reserva nova espera a vez
    await lockNights(booked.map(({ nightId }) => nightId));
    await lockPerson(id);
    const bookings = await db.booking.findMany({
      where: { customerId: id },
      select: { status: true, night: { select: { nightDate: true } } },
    });
    const today = agencyToday(now);
    const ahead = bookings.some(({ status, night }) =>
      stillAhead({ status, tripDate: night.nightDate.toISOString().slice(0, 10) }, today),
    );
    if (ahead) return false;

    await db.traveler.deleteMany({ where: { booking: { customerId: id } } });
    await db.booking.updateMany({ where: { customerId: id }, data: { guideNote: null } });
    await db.user.update({
      where: { id },
      data: {
        ...erasedPerson(id),
        erasedAt: now,
        sessions: { deleteMany: {} },
        accounts: { deleteMany: {} },
        messages: { deleteMany: {} },
        watches: { deleteMany: {} },
      },
    });
    return true;
  });
  // Os códigos de link não têm cópia (workspace_id). Se isto falhar, eles vencem sozinhos, e a
  // conta já não abre
  if (erased) await getDb().verification.deleteMany({ where: { value: id } });
  return erased;
}

export interface Cleaned {
  travelers: number;
  notes: number;
  reasons: number;
  messages: number;
  sessions: number;
}

// Só na cópia principal: as da demonstração somem inteiras em 24 horas
export async function deleteOldData(allDb: Db, now: Date): Promise<Cleaned> {
  const db = workspaceDb(MAIN_WORKSPACE);
  const before = (days: number) => new Date(addDays(agencyToday(now), -days));
  const night = { nightDate: { lt: before(KEEP.tripDetails) } };
  // Quem ainda não escolheu a data nova continua com a viagem aberta
  const over = { night, status: { not: "choose_date" as const } };

  const travelers = await db.traveler.deleteMany({ where: { booking: over } });
  const notes = await db.booking.updateMany({
    where: { ...over, guideNote: { not: null } },
    data: { guideNote: null },
  });
  const reasons = await db.swapRequest.updateMany({
    where: { night, closedAt: { not: null }, reason: { not: "" } },
    data: { reason: "" },
  });
  const messages = await db.message.deleteMany({
    where: { createdAt: { lt: before(KEEP.messages) }, status: { not: "pending" } },
  });
  const sessions = await allDb.session.deleteMany({ where: { expiresAt: { lte: now } } });
  await allDb.verification.deleteMany({ where: { expiresAt: { lte: now } } });
  return {
    travelers: travelers.count,
    notes: notes.count,
    reasons: reasons.count,
    messages: messages.count,
    sessions: sessions.count,
  };
}
