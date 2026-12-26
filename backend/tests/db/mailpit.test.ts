// O Mailpit de verdade, ligado pelo compose.yaml ou pelo CI. Sem ele, este teste é pulado
import { randomUUID } from "node:crypto";
import { expect, it } from "vitest";
import { mailpitSender } from "../../src/lib/mailpit.ts";

const url = process.env.MAILPIT_URL;

it.skipIf(!url)("o e-mail chega ao Mailpit, com os acentos certos", async () => {
  const subject = `Observação ${randomUUID()}`;
  const text = "Olá!\n\nSua noite de estrelas está reservada.";
  await mailpitSender(url!)({ id: "1", to: "ana@exemplo.com", subject, text });

  const res = await fetch(new URL("/api/v1/message/latest", url));
  const { To, Subject, Text } = (await res.json()) as Record<string, unknown>;
  expect(To).toMatchObject([{ Address: "ana@exemplo.com" }]);
  expect(Subject).toBe(subject);
  expect(String(Text).replaceAll("\r\n", "\n").trim()).toBe(text);
});
