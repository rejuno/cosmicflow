/*
 * O NÚMERO DE CADA PEDIDO: volta na resposta e aparece no registro do servidor.
 * Quem vê um erro na tela informa o número, e nós achamos o que aconteceu.
 */
import { randomBytes } from "node:crypto";
import type { RequestHandler } from "express";
import { insideRequest, log } from "../lib/log.ts";

export const REQUEST_NUMBER = "X-Request-Id";

const LONGEST_PATH = 200;

// Sempre um número nosso, mesmo que o pedido traga um: assim ninguém escreve no nosso registro
export const requestNumber: RequestHandler = (req, res, next) => {
  const id = randomBytes(6).toString("hex");
  const start = performance.now();
  // Sem o que vem depois do "?": ali podem estar a localização e outros dados da pessoa
  const path = req.originalUrl.split("?", 1)[0]!.slice(0, LONGEST_PATH);
  res.set(REQUEST_NUMBER, id);

  insideRequest(id, () => {
    // "close" acontece sempre, até quando a pessoa fecha a página antes da resposta
    res.on("close", () => {
      // O vigia pergunta a cada 5 minutos se o servidor está de pé: só interessa quando não está
      if (path === "/health" && res.statusCode < 400) return;
      const result = res.writableFinished ? res.statusCode : "interrompido";
      const time = Math.round(performance.now() - start);
      insideRequest(id, () => log.info(`${req.method} ${path} ${result} ${time} ms`));
    });
    next();
  });
};
