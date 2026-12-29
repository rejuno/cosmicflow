/*
 * RENOVA AS NOITES DE EXEMPLO, uma vez por dia, no primeiro pedido da lista.
 * Nesse momento o banco já está acordado por outro motivo: não gastamos o limite grátis dele
 * com um relógio rodando sem ninguém no site.
 */
import { agencyToday } from "../domain/agencyDay.ts";
// eslint-disable-next-line no-restricted-imports -- addMissingNights escolhe a cópia principal
import { getDb } from "../lib/db.ts";
import { errorMessage } from "../lib/errors.ts";
import { addMissingNights } from "../lib/sampleNights.ts";
import { log } from "../lib/log.ts";
import { hasSampleData } from "../lib/options.ts";

let current: { day: string; work: Promise<void> } | undefined;

// Nunca falha: se der erro, a lista sai com as noites que existem, e o próximo pedido tenta de novo
export function renewSampleNights(now = new Date()): Promise<void> {
  if (!hasSampleData()) return Promise.resolve();
  const day = agencyToday(now);
  if (current?.day === day) return current.work; // já feito, ou outro pedido está fazendo

  const work = (async () => {
    try {
      const added = await addMissingNights(getDb(), now);
      if (added > 0) log.info(`Noites de exemplo criadas: ${added}`);
    } catch (err) {
      log.error(`Falha ao renovar as noites de exemplo: ${errorMessage(err)}`);
      current = undefined;
    }
  })();
  current = { day, work };
  return work;
}
