import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { mailpitSender } from "../../src/lib/mailpit.ts";

const EMAIL = {
  id: "1",
  to: "ana@exemplo.com",
  subject: "Reserva confirmada: Observação",
  text: "Olá, Ana!\n\nTudo certo.",
};

let fake: Server;
afterEach(() => fake.close());

async function start(status: number, body: string) {
  const received: { url?: string; body: unknown }[] = [];
  fake = createServer((req, res) => {
    let sent = "";
    req.on("data", (part) => (sent += part));
    req.on("end", () => {
      received.push({ url: req.url, body: JSON.parse(sent) });
      res.writeHead(status).end(body);
    });
  });
  await new Promise<void>((ready) => fake.listen(0, "127.0.0.1", ready));
  return { received, url: `http://127.0.0.1:${(fake.address() as AddressInfo).port}` };
}

describe("o envio pelo Mailpit", () => {
  it("manda o e-mail no formato que ele espera", async () => {
    const { received, url } = await start(200, '{"ID":"x"}');
    await mailpitSender(url)(EMAIL);
    expect(received).toEqual([
      {
        url: "/api/v1/send",
        body: {
          From: { Name: "Trilha Celeste", Email: "ola@trilhaceleste.example" },
          To: [{ Email: EMAIL.to }],
          Subject: EMAIL.subject,
          Text: EMAIL.text,
        },
      },
    ]);
  });

  it("recusado: o erro não repete o endereço da pessoa", async () => {
    const { url } = await start(400, `{"Error":"invalid To address: ${EMAIL.to}"}`);
    await expect(mailpitSender(url)(EMAIL)).rejects.toThrow(/^o Mailpit respondeu 400$/);
  });
});
