/*
 * VALIDAÇÃO DOS PARÂMETROS DA URL (?a=1&b=2) COM ZOD
 * Confere o req.query contra um esquema. Se passar, os dados já convertidos
 * ficam em res.locals.query; se não, responde 400 dizendo qual campo está errado.
 * (No Express 5 o req.query é só de leitura, por isso o res.locals.)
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

export function validateQuery<S extends z.ZodType>(schema: S): ValidatedQuery<S> {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      // { lat: "Latitude deve estar entre -90 e 90", ... }: a primeira mensagem de cada campo
      const details: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const field = issue.path.join(".");
        details[field] ??= issue.message;
      }
      res.status(400).json({ error: "Parâmetros inválidos", details });
      return;
    }

    res.locals.query = result.data;
    next();
  };
}
