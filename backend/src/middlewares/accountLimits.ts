/*
 * LIMITES DAS ROTAS DE CONTA
 * Estes pedidos chegam pela Vercel, que repassa o site para cá. Para o Render, todos parecem vir
 * dela, então o IP do visitante está no primeiro endereço de X-Forwarded-For.
 * Quem chama o Render direto pode inventar esse endereço. Por isso há sempre um segundo limite,
 * em algo que a pessoa não escolhe: o IP da conexão ou a conta que ela tenta abrir.
 */
import { isIP } from "node:net";
import type { Request } from "express";
import { ipKeyGenerator, rateLimit } from "express-rate-limit";

const MINUTE = 60 * 1000;

export function visitorIp(req: Pick<Request, "headers" | "ip">): string {
  const first =
    String(req.headers["x-forwarded-for"] ?? "")
      .split(",")[0]
      ?.trim() ?? "";
  return ipKeyGenerator(isIP(first) ? first : (req.ip ?? ""));
}

function limiter(
  windowMs: number,
  limit: number,
  keyGenerator: (req: Request) => string,
  options: { error: string; skipSuccessfulRequests?: boolean },
) {
  const { error, ...rest } = options;
  return rateLimit({
    windowMs,
    limit,
    keyGenerator,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error },
    ...rest,
  });
}

const TOO_MANY = "Muitos pedidos. Espere um minuto e tente de novo.";

export const accountLimits = [
  limiter(MINUTE, 600, (req) => ipKeyGenerator(req.ip ?? ""), { error: TOO_MANY }),
  limiter(MINUTE, 60, visitorIp, { error: TOO_MANY }),
];

const TOO_MANY_TRIES = {
  error: "Muitas tentativas. Espere 15 minutos e tente de novo.",
  skipSuccessfulRequests: true, // só conta quem errou
};

// Roda depois da validação: o e-mail já está em minúsculas
export const signInLimits = [
  limiter(15 * MINUTE, 20, visitorIp, TOO_MANY_TRIES),
  limiter(15 * MINUTE, 10, (req) => String(req.res?.locals.body.email), TOO_MANY_TRIES),
];

// Para quem já entrou e mexe no código do celular. Roda depois de requireUser
export const twoFactorLimit = limiter(
  15 * MINUTE,
  10,
  (req) => String(req.res?.locals.user.id),
  TOO_MANY_TRIES,
);

// Outro contador: errar a senha aqui não pode travar o código do celular
export const eraseLimit = limiter(
  15 * MINUTE,
  10,
  (req) => String(req.res?.locals.user.id),
  TOO_MANY_TRIES,
);
// Junta tudo o que existe sobre a pessoa: é a consulta mais pesada da conta
export const downloadLimit = limiter(60 * MINUTE, 10, (req) => String(req.res?.locals.user.id), {
  error: "Você já baixou seus dados várias vezes. Tente de novo em uma hora.",
});

// Na entrada, a conta só é conhecida pelo cookie: quem conta os erros dela é o Better Auth
export const codeLimit = limiter(15 * MINUTE, 20, visitorIp, TOO_MANY_TRIES);

// Pedir links por e-mail. Aqui todos os pedidos contam, porque cada um pode virar uma mensagem na
// caixa de alguém. Roda depois da validação
const TOO_MANY_EMAILS = { error: "Muitos pedidos para este e-mail. Tente de novo em uma hora." };
export const emailLimits = [
  limiter(60 * MINUTE, 20, visitorIp, TOO_MANY_EMAILS),
  limiter(60 * MINUTE, 5, (req) => String(req.res?.locals.body.email), TOO_MANY_EMAILS),
];
export const confirmationLimit = limiter(
  60 * MINUTE,
  5,
  (req) => String(req.res?.locals.user.id),
  TOO_MANY_EMAILS,
);
// Cada convite é um e-mail para um endereço que a dona digitou
export const inviteLimit = limiter(60 * MINUTE, 20, (req) => String(req.res?.locals.user.id), {
  error: "Muitos convites. Tente de novo em uma hora.",
});
// Cada reserva feita pela equipe é um e-mail para o cliente
export const deskBookingLimit = limiter(60 * MINUTE, 60, (req) => String(req.res?.locals.user.id), {
  error: "Muitas reservas seguidas. Tente de novo em uma hora.",
});
export const linkLimit = limiter(15 * MINUTE, 20, visitorIp, TOO_MANY_TRIES);

// Cada demonstração cria umas 35 linhas no banco
const TOO_MANY_DEMOS = { error: "Muitas demonstrações abertas. Tente de novo em uma hora." };
export const demoLimits = [
  limiter(60 * MINUTE, 100, (req) => ipKeyGenerator(req.ip ?? ""), TOO_MANY_DEMOS),
  limiter(60 * MINUTE, 30, visitorIp, TOO_MANY_DEMOS),
];

export const signUpLimit = limiter(60 * MINUTE, 10, visitorIp, {
  error: "Muitos cadastros deste endereço. Tente de novo em uma hora.",
});
