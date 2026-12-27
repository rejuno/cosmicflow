/*
 * CONTAS: criar, entrar, sair e saber quem entrou.
 * Os endereços começam em /v1, no próprio site: a Vercel repassa ao servidor. Se fossem direto para
 * o Render, o navegador não mandaria o cookie do login.
 */
import { ApiError, errorCode } from "./api";
import type { Person, SignUpData, TwoFactorSetup } from "./types";

// O servidor diz o que está errado em cada campo
export class FormError extends ApiError {
  fields: Record<string, string>;

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(status, message);
    this.name = "FormError";
    this.fields = fields;
  }
}

const NO_ANSWER = "Não conseguimos falar com o servidor. Tente de novo em instantes.";

export async function send(
  path: string,
  body: object = {},
  method: "POST" | "PUT" | "DELETE" = "POST",
): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new FormError(0, NO_ANSWER);
  }
  if (response.ok) return response;
  // Um erro da Vercel ou do Render pode não vir em JSON
  const answer = (await response.json().catch(() => null)) as {
    error?: string;
    details?: Record<string, string>;
  } | null;
  const code = errorCode(response);
  const failure = code ? `${NO_ANSWER} Código do erro: ${code}` : NO_ANSWER;
  const message = response.status < 500 && answer?.error ? answer.error : failure;
  throw new FormError(response.status, message, answer?.details);
}

const readPerson = async (response: Response) => ((await response.json()) as { user: Person }).user;

export const signUp = async (data: SignUpData) => readPerson(await send("/v1/auth/sign-up", data));

// null: a senha está certa, mas falta o código do celular
export async function signIn(data: { email: string; password: string }): Promise<Person | null> {
  const response = await send("/v1/auth/sign-in", data);
  return ((await response.json()) as { user?: Person }).user ?? null;
}

// Pede um link por e-mail. false: este site ainda não envia e-mails
const askLink = async (path: string, data?: object) =>
  ((await (await send(path, data)).json()) as { canSend: boolean }).canSend;

export const askNewPassword = (email: string) => askLink("/v1/auth/forgot-password", { email });
export const askConfirmation = () => askLink("/v1/me/confirmation");

// O código vem do link que chegou no e-mail
export const resetPassword = async (data: { code: string; password: string }) =>
  void (await send("/v1/auth/reset-password", data));
export const confirmEmail = async (code: string) =>
  void (await send("/v1/auth/confirm-email", { code }));

// Uma cópia particular dos dados de exemplo. Pedir de novo com outro papel continua na mesma
export const enterDemo = async (role: Person["role"]) =>
  readPerson(await send("/v1/auth/demo", { role }));

// Depois de signIn: 6 números do aplicativo ou um código reserva
export const verifyCode = async (code: string) =>
  readPerson(await send("/v1/auth/two-factor/verify", { code }));

export const setUpTwoFactor = async (password: string): Promise<TwoFactorSetup> =>
  (await send("/v1/auth/two-factor/setup", { password })).json();

export const activateTwoFactor = async (code: string) =>
  readPerson(await send("/v1/auth/two-factor/activate", { code }));

export const removeTwoFactor = async (data: { password: string; code: string }) =>
  readPerson(await send("/v1/auth/two-factor/remove", data));

export const signOut = async () => void (await send("/v1/auth/sign-out"));

// Para o que é de quem entrou. O endereço também é o do próprio site
export async function getOwn<T>(path: string): Promise<T> {
  const response = await fetch(path);
  if (!response.ok) {
    const message = `Resposta ${response.status} em ${path}`;
    throw new ApiError(response.status, message, errorCode(response));
  }
  return (await response.json()) as T;
}

// null: ninguém entrou neste navegador, ou a entrada venceu
export async function getMe(): Promise<Person | null> {
  const response = await fetch("/v1/me");
  if (response.status === 401) return null;
  if (!response.ok) {
    const message = "Não foi possível conferir quem entrou";
    throw new ApiError(response.status, message, errorCode(response));
  }
  return readPerson(response);
}
