/*
 * A DEMONSTRAÇÃO: entrar sem cadastro, em uma cópia dos dados que é só do visitante.
 * A cópia nasce dos dados inventados (domain/sampleData.ts), nunca do banco principal:
 * assim nenhum dado de uma pessoa de verdade vai parar nela.
 */
import { isAPIError } from "better-auth/api";
import { CUSTOMER, DEMO_PEOPLE, OTHER_CUSTOMERS, sampleEmail, TEAM } from "../domain/sampleData.ts";
import { getAuth } from "../lib/auth.ts";
// eslint-disable-next-line no-restricted-imports -- criar e apagar cópias é daqui
import { getDb } from "../lib/db.ts";
import { HttpError } from "../lib/errors.ts";
import { hasDemo } from "../lib/options.ts";
import { addSampleBookings } from "../lib/sampleBookings.ts";
import { fillWorkspace } from "../lib/sampleNights.ts";
import { clearOldDemos, createDemo, findDemo, workspaceDb, type Demo } from "../lib/workspaces.ts";
import type { DemoBody, Me } from "../schemas/account.ts";
import { accessRemoved, toMe, type WithCookies } from "./account.ts";

// Um teto para o banco grátis: com umas 80 linhas cada uma, dá uns 40 mil linhas
export const MAX_DEMOS = 500;

// O cookie guarda qual é a cópia do navegador, para trocar de papel sem perder o que foi feito.
// O id tem 122 bits sorteados: ninguém adivinha o de outra pessoa, e nenhuma resposta mostra
const isProduction = () => process.env.NODE_ENV === "production";
const cookieName = () => (isProduction() ? "__Secure-trilha.demo" : "trilha.demo");

function demoCookie({ id, expiresAt }: Demo): string {
  return [
    `${cookieName()}=${id}`,
    "Path=/v1/auth/demo",
    `Expires=${expiresAt.toUTCString()}`,
    "HttpOnly",
    "SameSite=Lax",
    ...(isProduction() ? ["Secure"] : []),
  ].join("; ");
}

async function demoOf(headers: Headers): Promise<Demo | null> {
  const cookies = (headers.get("cookie") ?? "").split(/;\s*/);
  const id = cookies.find((c) => c.startsWith(`${cookieName()}=`))?.split("=")[1] ?? "";
  return /^[0-9a-f-]{36}$/.test(id) ? findDemo(id) : null;
}

async function openDemo(): Promise<Demo> {
  const db = getDb();
  const now = new Date();
  // A limpeza pega carona no pedido: o banco já está acordado, e não é preciso um relógio
  if ((await clearOldDemos(db, now)) >= MAX_DEMOS) {
    throw new HttpError(429, "Há demonstrações demais abertas agora. Tente de novo mais tarde.");
  }
  const demo = await createDemo(db, now);
  await fillWorkspace(db, demo.id, [...TEAM, CUSTOMER, ...OTHER_CUSTOMERS], now);
  await addSampleBookings(db, demo.id, now);
  return demo;
}

export async function enterDemo({ role }: DemoBody, headers: Headers): Promise<WithCookies<Me>> {
  if (!hasDemo()) throw new HttpError(404, "Este site não tem demonstração");
  const { api } = getAuth();
  const demo = (await demoOf(headers)) ?? (await openDemo());
  const user = await workspaceDb(demo.id).user.findFirst({
    where: { email: sampleEmail(DEMO_PEOPLE[role], demo.id) },
  });
  if (!user) throw new Error("A demonstração não tem a pessoa deste papel");

  try {
    const { headers: out } = await api.signInDemo({
      body: { userId: user.id },
      headers,
      returnHeaders: true,
    });
    await api.signOut({ headers }); // a sessão de antes, se havia uma
    return {
      data: toMe(user, demo.expiresAt),
      cookies: [demoCookie(demo), ...out.getSetCookie()],
    };
  } catch (err) {
    if (isAPIError(err) && err.body?.code === "ACCESS_REMOVED") throw accessRemoved();
    throw err;
  }
}
