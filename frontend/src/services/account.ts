/*
 * CONTAS: criar, entrar, sair e saber quem entrou.
 * Os endereços começam em /v1, no próprio site: a Vercel repassa ao servidor. Se fossem direto para
 * o Render, o navegador não mandaria o cookie do login.
 */
import { ApiError } from "./api";
import type { Person, SignUpData } from "./types";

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

async function send(path: string, body: object = {}): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(path, {
      method: "POST",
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
  const message = response.status < 500 && answer?.error ? answer.error : NO_ANSWER;
  throw new FormError(response.status, message, answer?.details);
}

const readPerson = async (response: Response) => ((await response.json()) as { user: Person }).user;

export const signUp = async (data: SignUpData) => readPerson(await send("/v1/auth/sign-up", data));

export const signIn = async (data: { email: string; password: string }) =>
  readPerson(await send("/v1/auth/sign-in", data));

export const signOut = async () => void (await send("/v1/auth/sign-out"));

// null: ninguém entrou neste navegador, ou a entrada venceu
export async function getMe(): Promise<Person | null> {
  const response = await fetch("/v1/me");
  if (response.status === 401) return null;
  if (!response.ok) throw new ApiError(response.status, "Não foi possível conferir quem entrou");
  return readPerson(response);
}
