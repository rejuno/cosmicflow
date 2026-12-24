/*
 * VALIDAÇÃO DOS PARÂMETROS DA URL (?a=1&b=2) COM ZOD
 * Confere o req.query contra um esquema. Se passar, os dados já convertidos
 * ficam em res.locals.query; se não, responde 400 dizendo qual campo está errado.
 * (No Express 5 o req.query é só de leitura, por isso o res.locals.)
 */
export function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      // { lat: "Latitude deve estar entre -90 e 90", ... }: a primeira mensagem de cada campo
      const details = {};
      for (const issue of result.error.issues) {
        const field = issue.path.join(".");
        details[field] ??= issue.message;
      }
      return res.status(400).json({ error: "Parâmetros inválidos", details });
    }

    res.locals.query = result.data;
    next();
  };
}
