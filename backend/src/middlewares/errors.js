/*
 * RECEPÇÃO ÚNICA DE ERROS
 * O Express 5 entrega aqui, sozinho, qualquer erro das rotas (inclusive das funções async).
 * Assim nenhuma rota precisa do seu próprio try/catch.
 */

// Endereço que não bateu com nenhuma rota → 404 em JSON (no lugar da página HTML do Express)
export function notFound(req, res) {
  res.status(404).json({ error: `Rota não encontrada: ${req.method} ${req.path}` });
}

// Middleware de erro: o Express reconhece pelos 4 parâmetros (err, req, res, next)
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  // Erros "do cliente" que o próprio Express já marca (ex.: JSON mal formado → 400)
  const status = err.status >= 400 && err.status < 500 ? err.status : 500;
  if (status === 500) console.error(err);
  res.status(status).json({
    error: status === 500 ? "Erro interno no servidor" : err.message,
  });
}