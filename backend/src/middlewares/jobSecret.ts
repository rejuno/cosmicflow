/*
 * A PORTA DO ROBÔ: só entra quem traz o segredo combinado, que fica no Render e no GitHub.
 * Compara os hashes no mesmo tempo sempre: a demora da resposta não conta quantas letras acertaram.
 */
import { createHash, timingSafeEqual } from "node:crypto";
import type { RequestHandler } from "express";
import { HttpError } from "../lib/errors.ts";

export const MIN_JOB_SECRET = 32;
const hash = (text: string) => createHash("sha256").update(text).digest();

export const requireJobSecret: RequestHandler = (req, _res, next) => {
  const secret = process.env.JOB_SECRET ?? "";
  if (secret.length < MIN_JOB_SECRET) throw new HttpError(503, "A tarefa não está configurada");
  const [scheme, given = ""] = (req.headers.authorization ?? "").split(" ");
  if (scheme !== "Bearer" || !timingSafeEqual(hash(given), hash(secret))) {
    throw new HttpError(401, "Segredo da tarefa não confere");
  }
  next();
};
