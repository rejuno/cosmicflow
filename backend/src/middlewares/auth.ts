/*
 * A PORTARIA: quem é você (401) e o que você pode (403).
 * Toda rota com dado de alguém passa por aqui antes.
 */
import { fromNodeHeaders } from "better-auth/node";
import type { RequestHandler, Response } from "express";
import { can, mayEver, needsTwoFactor, type Action } from "../domain/permissions.ts";
import { HttpError } from "../lib/errors.ts";
import type { Me } from "../schemas/account.ts";
import { findCurrentUser } from "../services/account.ts";
import { isAllowedOrigin } from "./cors.ts";

type WithUser = RequestHandler<
  Record<string, string>,
  unknown,
  unknown,
  unknown,
  { user: Me; workspaceId: string }
>;

export function sendCookies(res: Response, cookies: string[]): void {
  if (cookies.length > 0) res.append("Set-Cookie", cookies);
}

// Sem login, responde 401. Com login, a pessoa fica em res.locals.user, e a cópia dos dados dela
// em res.locals.workspaceId
export const requireUser: WithUser = async (req, res, next) => {
  const { data, cookies } = await findCurrentUser(fromNodeHeaders(req.headers));
  sendCookies(res, cookies);
  if (!data) throw new HttpError(401, "Entre na sua conta para continuar");
  res.locals.user = data.user;
  res.locals.workspaceId = data.workspaceId;
  next();
};

export const TWO_FACTOR_REQUIRED = "Ative o código do celular em Minha conta para continuar";

type Check = (person: Me, action: Action) => boolean;

function onlyIf(allowed: Check, action: Action): WithUser[] {
  return [
    requireUser,
    (_req, res, next) => {
      const { user } = res.locals;
      if (needsTwoFactor(user) && !user.twoFactor) throw new HttpError(403, TWO_FACTOR_REQUIRED);
      if (!allowed(user, action)) throw new HttpError(403, "Sua conta não pode fazer isso");
      next();
    },
  ];
}

// Para ações que não dependem de uma noite
export const requirePermission = (action: Action) => onlyIf(can, action);

// Para as que dependem: aqui só passa quem pode em alguma noite. O serviço chama can() com a noite
export const requireNightPermission = (action: Action) => onlyIf(mayEver, action);

// O navegador manda o cookie sozinho. Sem isto, outro site poderia agir em nome da pessoa
export const onlyFromOurSite: RequestHandler = (req, _res, next) => {
  const { origin } = req.headers;
  const reads = req.method === "GET" || req.method === "HEAD";
  if (!reads && origin && !isAllowedOrigin(origin)) {
    throw new HttpError(403, "Pedido recusado: ele não veio do nosso site");
  }
  next();
};

// Resposta com dado de alguém não fica guardada em lugar nenhum do caminho
export const neverStore: RequestHandler = (_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
};
