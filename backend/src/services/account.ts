/*
 * CONTAS: criar, entrar, sair e saber quem está pedindo. Não conhece o Express.
 * Cada função devolve também os cookies que o navegador precisa guardar ou apagar.
 */
import { isAPIError } from "better-auth/api";
import { getAuth } from "../lib/auth.ts";
import { getDb } from "../lib/db.ts";
import { HttpError } from "../lib/errors.ts";
import type { Me, SignInBody, SignUpBody } from "../schemas/account.ts";

export interface WithCookies<T> {
  data: T;
  cookies: string[];
}

const EMAIL_TAKEN = "Esse e-mail já tem conta. Use Entrar";

function toMe(user: { id: string; name: string; email: string; role?: string | null }): Me {
  return { id: user.id, name: user.name, email: user.email, role: user.role as Me["role"] };
}

const emailTaken = () => new HttpError(409, EMAIL_TAKEN, { email: EMAIL_TAKEN });

export async function signUp(body: SignUpBody, headers: Headers): Promise<WithCookies<Me>> {
  const { acceptedTerms, birthDate, ...rest } = body;
  try {
    const { response, headers: out } = await getAuth().api.signUpEmail({
      body: {
        ...rest,
        birthDate: new Date(birthDate),
        ...(acceptedTerms && { termsAcceptedAt: new Date() }),
      },
      headers,
      returnHeaders: true,
    });
    return { data: toMe(response.user), cookies: out.getSetCookie() };
  } catch (err) {
    if (!isAPIError(err)) throw err;
    if (err.body?.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") throw emailTaken();
    // Dois cliques ao mesmo tempo: os dois passam pela conferência, e o banco recusa o segundo
    const taken = await getDb().user.count({ where: { email: body.email } });
    if (taken) throw emailTaken();
    throw new Error(`Falha ao criar a conta: ${err.body?.code ?? "sem código"}`, { cause: err });
  }
}

export async function signIn(body: SignInBody, headers: Headers): Promise<WithCookies<Me>> {
  try {
    const { response, headers: out } = await getAuth().api.signInEmail({
      body,
      headers,
      returnHeaders: true,
    });
    return { data: toMe(response.user), cookies: out.getSetCookie() };
  } catch (err) {
    if (!isAPIError(err)) throw err;
    if (err.body?.code === "ACCESS_REMOVED")
      throw new HttpError(403, "O acesso desta conta foi retirado");
    // A mesma mensagem para e-mail que não existe e senha errada: não contamos quem é cliente
    if (err.statusCode === 401) throw new HttpError(401, "E-mail ou senha não conferem");
    throw err;
  }
}

export async function signOut(headers: Headers): Promise<string[]> {
  const { headers: out } = await getAuth().api.signOut({ headers, returnHeaders: true });
  return out.getSetCookie();
}

// Quem está pedindo, ou null. O papel e o acesso são lidos do banco a cada pedido
export async function findCurrentUser(headers: Headers): Promise<WithCookies<Me | null>> {
  const { response, headers: out } = await getAuth().api.getSession({
    headers,
    returnHeaders: true,
  });
  const user = response?.user;
  return { data: user?.active ? toMe(user) : null, cookies: out.getSetCookie() };
}

export function listTeam() {
  return getDb().user.findMany({
    select: { id: true, name: true, email: true, phone: true, role: true, active: true },
    where: { role: { in: ["guide", "owner"] } },
    orderBy: { name: "asc" },
  });
}
