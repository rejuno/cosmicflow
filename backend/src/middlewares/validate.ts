/*
 * VALIDAÇÃO DOS PEDIDOS COM ZOD: os parâmetros da URL (?a=1&b=2) e o corpo (JSON)
 * Se passar, os dados já convertidos ficam em res.locals; se não, responde 400 dizendo
 * qual campo está errado. (No Express 5 o req.query é só de leitura, por isso o res.locals.)
 */
import type { RequestHandler } from "express";
import type { z } from "zod";

// O tipo dos dados sai do próprio esquema: a regra e o tipo não podem discordar
type ValidatedQuery<S extends z.ZodType> = RequestHandler<
  Record<string, string>, // parâmetros do endereço
  unknown, // resposta
  unknown, // corpo do pedido
  unknown, // ?a=1&b=2 como chegou, ainda sem conferir
  { query: z.infer<S> } // res.locals, já conferido
>;

type ValidatedBody<S extends z.ZodType> = RequestHandler<
  Record<string, string>,
  unknown,
  unknown,
  unknown,
  { body: z.infer<S> }
>;

// { lat: "Latitude deve estar entre -90 e 90", ... }: a primeira mensagem de cada campo
function fieldErrors(error: z.ZodError): Record<string, string> {
  const details: Record<string, string> = {};
  for (const issue of error.issues) details[issue.path.join(".")] ??= issue.message;
  return details;
}

export function validateQuery<S extends z.ZodType>(schema: S): ValidatedQuery<S> {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      res.status(400).json({ error: "Parâmetros inválidos", details: fieldErrors(result.error) });
      return;
    }
    res.locals.query = result.data;
    next();
  };
}

export function validateBody<S extends z.ZodType>(schema: S): ValidatedBody<S> {
  return (req, res, next) => {
    // Sem corpo, confere um objeto vazio: a resposta diz quais campos faltam
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      res.status(400).json({ error: "Confira os campos", details: fieldErrors(result.error) });
      return;
    }
    res.locals.body = result.data;
    next();
  };
}
