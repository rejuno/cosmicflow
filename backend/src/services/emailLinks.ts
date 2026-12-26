/*
 * OS LINKS QUE CHEGAM POR E-MAIL: criar outra senha e confirmar o endereço (decisão 0015).
 * Aqui só se pede o link. Quem cria o código secreto é o carteiro, na hora de enviar.
 */
import { isAPIError } from "better-auth/api";
import { getAuth } from "../lib/auth.ts";
// eslint-disable-next-line no-restricted-imports -- as contas com e-mail de verdade são da principal
import { getDb } from "../lib/db.ts";
import { errorMessage, HttpError } from "../lib/errors.ts";
import { askPasswordReset } from "../lib/messages.ts";
import type { Me, NewPasswordBody } from "../schemas/account.ts";
import { canSendEmail, wakeCourier } from "./courier.ts";
import { log } from "../lib/log.ts";

// A resposta é a mesma com ou sem conta: não contamos quem é cliente
export async function forgotPassword(email: string): Promise<{ canSend: boolean }> {
  const canSend = canSendEmail();
  if (canSend) {
    await askPasswordReset(getDb(), email);
    wakeCourier();
  }
  return { canSend };
}

const usedOrExpired = () =>
  new HttpError(400, "Este link já foi usado ou passou do prazo. Peça outro.");

export async function resetPassword({ code, password }: NewPasswordBody): Promise<void> {
  await callAuth(() =>
    getAuth().api.resetPassword({ body: { token: code, newPassword: password } }),
  );
  wakeCourier(); // o aviso de que a senha foi trocada, gravado em lib/auth.ts
}

export const confirmEmail = async (code: string): Promise<void> =>
  void (await callAuth(() => getAuth().api.confirmEmail({ body: { code } })));

async function callAuth<T>(call: () => Promise<T>): Promise<T> {
  try {
    return await call();
  } catch (err) {
    if (isAPIError(err) && err.body?.code === "INVALID_TOKEN") throw usedOrExpired();
    throw err;
  }
}

export async function askEmailConfirmation(user: Me): Promise<{ canSend: boolean }> {
  if (user.emailConfirmed) throw new HttpError(409, "Seu e-mail já está confirmado");
  // As pessoas da demonstração são inventadas
  const canSend = canSendEmail() && user.demoUntil === null;
  if (canSend) {
    await getDb().message.create({ data: { kind: "email_confirmation", userId: user.id } });
    wakeCourier();
  }
  return { canSend };
}

// A conta já existe: se o pedido do link falhar, a pessoa entra assim mesmo e pede outro depois
export async function welcome(user: Me): Promise<void> {
  try {
    await askEmailConfirmation(user);
  } catch (err) {
    log.error(`Falha ao pedir a confirmação do e-mail: ${errorMessage(err)}`);
  }
}
