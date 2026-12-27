/*
 * RECEPÇÃO ÚNICA DE ERROS
 * O Express 5 entrega aqui, sozinho, qualquer erro das rotas (inclusive das funções async).
 * Assim nenhuma rota precisa do seu próprio try/catch.
 */

import type { ErrorRequestHandler, RequestHandler } from "express";
import { errorMessage, HttpError } from "../lib/errors.ts";
import { log } from "../lib/log.ts";

// Endereço que não bateu com nenhuma rota → 404 em JSON (no lugar da página HTML do Express)
export const notFound: RequestHandler = (req, res) => {
  res.status(404).json({ error: `Rota não encontrada: ${req.method} ${req.path}` });
};

// Erros "do cliente" que o próprio Express já marca (ex.: JSON mal formado → 400).
// Todo o resto é problema nosso: 500. HttpError é escrito por nós, então o status dele vale sempre
function errorStatus(err: unknown): number {
  if (err instanceof HttpError) return err.status;
  if (typeof err !== "object" || err === null || !("status" in err)) return 500;
  const { status } = err;
  return typeof status === "number" && status >= 400 && status < 500 ? status : 500;
}

// Middleware de erro: o Express reconhece pelos 4 parâmetros (err, req, res, next)
export const errorHandler: ErrorRequestHandler = (err: unknown, _req, res, _next) => {
  const status = errorStatus(err);
  if (status === 500) log.error("Erro interno:", err);
  res.status(status).json({
    error: status === 500 ? "Erro interno no servidor" : errorMessage(err),
    ...(err instanceof HttpError && err.details && { details: err.details }),
  });
};
