/*
 * LIMITE DE PEDIDOS: cada IP pode fazer até `limit` pedidos por minuto.
 * Conta na memória do servidor (zera se o Render reiniciar; ok para um servidor só).
 */
import { rateLimit } from "express-rate-limit";

export function createApiLimiter(limit = 60) {
  return rateLimit({
    windowMs: 60 * 1000, // janela de 1 minuto
    limit,
    standardHeaders: "draft-8", // avisa o cliente quanto falta (cabeçalho RateLimit)
    legacyHeaders: false,
    message: { error: "Muitos pedidos. Espere um minuto e tente de novo." },
  });
}
