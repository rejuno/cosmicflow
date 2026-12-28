/*
 * O CÓDIGO DO CELULAR (TOTP): 6 números que mudam a cada 30 segundos.
 * O servidor e o aplicativo guardam o mesmo segredo e fazem a mesma conta com a hora atual,
 * por isso o celular nem precisa de internet.
 */
import { isAPIError } from "better-auth/api";
import { getAuth } from "../lib/auth.ts";
import { HttpError } from "../lib/errors.ts";
import type { Me, RemoveTwoFactorBody, TwoFactorSetup } from "../schemas/account.ts";
import { accessRemoved, findCurrentUser, type WithCookies } from "./account.ts";

const WRONG_CODE = "O código não confere. Espere aparecer o próximo e tente de novo";
const WRONG_PASSWORD = "A senha não confere";
const START_AGAIN = "O tempo para digitar o código acabou. Entre de novo com a sua senha";

const isAppCode = (code: string) => /^\d{6}$/.test(code);

// { "erro da biblioteca": o nosso erro }. O que não está na lista segue como falha do servidor
async function translate<T>(call: Promise<T>, errors: Record<string, () => HttpError>): Promise<T> {
  try {
    return await call;
  } catch (err) {
    const known = isAPIError(err) ? errors[err.body?.code ?? ""] : undefined;
    throw known ? known() : err;
  }
}

const wrongCode = (status: number) => () => new HttpError(status, WRONG_CODE, { code: WRONG_CODE });
const wrongPassword = () => new HttpError(400, WRONG_PASSWORD, { password: WRONG_PASSWORD });

// Os cookies de uma resposta, no formato em que o navegador os manda de volta
function asRequest(setCookies: string[]): Headers {
  return new Headers({ cookie: setCookies.map((cookie) => cookie.split(";")[0]).join("; ") });
}

// Só o cookie que prova que a senha já foi conferida. Com uma sessão aberta junto,
// a biblioteca conferiria o código dela, e sem contar os erros
function onlyChallenge(headers: Headers): Headers {
  const cookies = (headers.get("cookie") ?? "").split(/;\s*/);
  const challenge = cookies.filter((c) => /^(__Secure-)?trilha\.two_factor=/.test(c));
  return new Headers({ cookie: challenge.join("; ") });
}

// O segundo passo de entrar
export async function verifySignIn(code: string, headers: Headers): Promise<WithCookies<Me>> {
  const { api } = getAuth();
  const request = { body: { code }, headers: onlyChallenge(headers), returnHeaders: true } as const;
  const startAgain = () => new HttpError(401, START_AGAIN);
  const { headers: out } = await translate<{ headers: Headers }>(
    isAppCode(code) ? api.verifyTOTP(request) : api.verifyBackupCode(request),
    {
      INVALID_CODE: wrongCode(401),
      INVALID_BACKUP_CODE: wrongCode(401),
      INVALID_TWO_FACTOR_COOKIE: startAgain,
      TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE: startAgain,
      ACCOUNT_TEMPORARILY_LOCKED: () =>
        new HttpError(429, "Muitos códigos errados. Espere 15 minutos e tente de novo."),
      ACCESS_REMOVED: accessRemoved,
    },
  );
  const cookies = out.getSetCookie();
  // A resposta da biblioteca não traz o papel: lê a sessão que acabou de nascer
  const { data } = await findCurrentUser(asRequest(cookies));
  if (!data) throw accessRemoved();
  return { data: data.user, cookies };
}

// Mostra o segredo novo. O código só passa a valer depois de activate
export async function setUp(password: string, headers: Headers): Promise<TwoFactorSetup> {
  const result = await translate(
    getAuth().api.enableTwoFactor({ body: { password, method: "totp" }, headers }),
    {
      INVALID_PASSWORD: wrongPassword,
      TOTP_ALREADY_ENABLED: () => new HttpError(409, "O código do celular já está ativo"),
    },
  );
  if (result.method !== "totp") throw new Error("O login não devolveu o segredo do código");
  return { uri: result.totpURI, backupCodes: result.backupCodes };
}

export async function activate(code: string, me: Me, headers: Headers): Promise<WithCookies<Me>> {
  if (me.twoFactor) throw new HttpError(409, "O código do celular já está ativo");
  const { api } = getAuth();
  const { headers: out } = await translate(
    api.verifyTOTP({ body: { code }, headers, returnHeaders: true }),
    {
      INVALID_CODE: wrongCode(400),
      TOTP_NOT_ENABLED: () => new HttpError(409, "Comece de novo: peça outro QR Code"),
    },
  );
  const cookies = out.getSetCookie();
  // Quem já estava dentro só com a senha não pode ganhar os poderes da dona
  await api.revokeOtherSessions({ headers: asRequest(cookies) });
  return { data: { ...me, twoFactor: true }, cookies };
}

// Para o que não tem volta: quem já entrou prova de novo que é a dona da conta
export async function checkPassword(password: string, headers: Headers): Promise<void> {
  await translate(getAuth().api.verifyPassword({ body: { password }, headers }), {
    INVALID_PASSWORD: wrongPassword,
  });
}

// Para trocar de celular. Pede as duas provas de novo, mesmo para quem já entrou
export async function remove(
  { password, code }: RemoveTwoFactorBody,
  me: Me,
  headers: Headers,
): Promise<WithCookies<Me>> {
  if (!me.twoFactor) throw new HttpError(409, "O código do celular não está ativo");
  const { api } = getAuth();
  // A senha vem antes: errar a senha não pode gastar um código reserva
  await checkPassword(password, headers);
  await translate<unknown>(
    isAppCode(code)
      ? api.verifyTOTP({ body: { code }, headers })
      : api.verifyBackupCode({ body: { code, disableSession: true }, headers }),
    { INVALID_CODE: wrongCode(400), INVALID_BACKUP_CODE: wrongCode(400) },
  );
  const { headers: out } = await api.disableTwoFactor({
    body: { password },
    headers,
    returnHeaders: true,
  });
  return { data: { ...me, twoFactor: false }, cookies: out.getSetCookie() };
}
