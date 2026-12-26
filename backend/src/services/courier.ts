/*
 * O CARTEIRO: entrega o que está na caixa de saída, depois que a reserva já terminou (decisão 0014).
 * Ele não fica olhando o banco de tempos em tempos, porque isso gastaria o limite grátis.
 * Acorda quando chega uma mensagem, quando é hora de tentar outra vez e quando o servidor liga.
 */
import { bookingEmail, nextAttempt, stillMakesSense } from "../domain/messages.ts";
// eslint-disable-next-line no-restricted-imports -- o carteiro atende todas as cópias
import { getDb, type Db } from "../lib/db.ts";
import { errorMessage } from "../lib/errors.ts";
import {
  claimMessages,
  finishMessage,
  nextDelivery,
  postponeMessage,
  readMessage,
  type MessageRow,
} from "../lib/messages.ts";
import { FIVE_MINUTES, ONE_HOUR } from "../lib/time.ts";
import { MAIN_WORKSPACE } from "../lib/workspaces.ts";

export interface Email {
  /** Igual em todas as tentativas: o serviço de e-mail usa para não entregar duas vezes */
  id: string;
  to: string;
  subject: string;
  text: string;
}

/** Falhou? Lança um erro sem o endereço da pessoa, porque a mensagem dele vai para o log */
export type SendEmail = (email: Email) => Promise<void>;

const siteUrl = () => process.env.ALLOWED_ORIGINS?.split(",")[0]?.trim() || "http://localhost:5173";

function writeEmail({ id, kind, user, booking }: MessageRow, now: Date): Email {
  const { night, people, unitPriceCents } = booking;
  const facts = {
    bookingId: booking.id,
    customerName: user.name,
    tourName: night.tour.name,
    placeName: night.tour.place.name,
    guideName: night.guide.name,
    startsAt: night.startsAt,
    people,
    totalCents: people * unitPriceCents,
  };
  return { id, to: user.email, ...bookingEmail(kind, facts, siteUrl(), now) };
}

async function deliverOne(db: Db, id: string, send: SendEmail | null, now: Date): Promise<void> {
  const message = await readMessage(db, id);
  if (!message) return; // a demonstração se apagou
  if (!stillMakesSense(message.kind, message.booking.status)) {
    return finishMessage(db, id, "skipped", now);
  }
  // As pessoas da demonstração são inventadas: nada sai de verdade para elas
  if (!send || message.workspaceId !== MAIN_WORKSPACE) {
    return finishMessage(db, id, "simulated", now);
  }

  try {
    await send(writeEmail(message, now));
  } catch (err) {
    const retryAt = nextAttempt(message.attempts, now);
    const then = retryAt ? "vamos tentar de novo" : "foi a última tentativa";
    console.error(
      `E-mail ${id}: tentativa ${message.attempts} falhou, ${then}: ${errorMessage(err)}`,
    );
    return retryAt ? postponeMessage(db, id, retryAt) : finishMessage(db, id, "failed", now);
  }
  await finishMessage(db, id, "sent", now);
}

// Entrega tudo o que está na hora e diz quando voltar. null: a caixa está vazia
export async function deliverMessages(
  db: Db,
  send: SendEmail | null,
  now?: Date,
): Promise<Date | null> {
  for (;;) {
    const ids = await claimMessages(db, now ?? new Date());
    if (ids.length === 0) return nextDelivery(db);
    for (const id of ids) await deliverOne(db, id, send, now ?? new Date());
  }
}

/* QUANDO ACORDAR */

let sender: SendEmail | null | undefined; // undefined: o carteiro ainda não começou a trabalhar
let working = false;
let calledAgain = false;
let alarm: NodeJS.Timeout | undefined;

async function work(send: SendEmail | null): Promise<void> {
  working = true;
  clearTimeout(alarm);
  let next: Date | null;
  try {
    do {
      calledAgain = false;
      next = await deliverMessages(getDb(), send);
    } while (calledAgain);
  } catch (err) {
    console.error(`O carteiro parou, e volta em 5 minutos: ${errorMessage(err)}`);
    next = new Date(Date.now() + FIVE_MINUTES);
  } finally {
    working = false;
  }
  if (next) {
    const wait = Math.min(Math.max(next.getTime() - Date.now(), 1000), ONE_HOUR);
    alarm = setTimeout(wakeCourier, wait);
  }
}

// Quem chama não espera: a resposta da reserva sai antes do e-mail
export function wakeCourier(): void {
  if (sender === undefined) return;
  if (working) calledAgain = true;
  else void work(sender);
}

// Só o server.ts chama: nos testes, ninguém entrega nada sem o teste pedir
export function startCourier(send: SendEmail | null): void {
  sender = send;
  wakeCourier();
}
