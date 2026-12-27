/*
 * O CÓDIGO DO LINK DE REMARCAÇÃO (decisão 0020)
 * Ele é uma assinatura do id do link, feita com o segredo do servidor. Assim o carteiro consegue
 * calcular o mesmo código a cada tentativa de envio, e o banco guarda só o hash.
 */
import { createHash, createHmac } from "node:crypto";
import { MIN_SECRET_LENGTH } from "./auth.ts";

export function linkCode(linkId: string): string {
  const secret = process.env.BETTER_AUTH_SECRET ?? "";
  if (secret.length < MIN_SECRET_LENGTH) throw new Error("BETTER_AUTH_SECRET falta ou é curta");
  // O prefixo separa os usos do segredo: uma assinatura daqui não serve em outro lugar
  return createHmac("sha256", secret)
    .update(`reschedule-link:${linkId}`)
    .digest()
    .subarray(0, 24) // 192 bits: 32 letras no link
    .toString("base64url");
}

export const hashCode = (code: string) => createHash("sha256").update(code).digest("hex");
