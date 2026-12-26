/*
 * MAILPIT: a caixa de entrada de teste do computador de quem desenvolve (decisão 0014).
 * Ele guarda o e-mail e mostra em http://localhost:8025. Nada chega à pessoa de verdade.
 */
import type { SendEmail } from "../services/courier.ts";

const FROM = { Name: "Trilha Celeste", Email: "ola@trilhaceleste.example" };
const TEN_SECONDS = 10_000;

export function mailpitSender(url: string): SendEmail {
  return async ({ to, subject, text }) => {
    const res = await fetch(new URL("/api/v1/send", url), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ From: FROM, To: [{ Email: to }], Subject: subject, Text: text }),
      signal: AbortSignal.timeout(TEN_SECONDS),
    });
    // Só o número: a explicação do Mailpit repete o endereço, e isto vai para o log
    if (!res.ok) throw new Error(`o Mailpit respondeu ${res.status}`);
  };
}
