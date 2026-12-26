import { describe, expect, it } from "vitest";
import { bookingEmail, nextAttempt, stillMakesSense } from "../../src/domain/messages.ts";

const NOW = new Date("2027-01-10T12:00:00Z");
const SITE = "https://site.exemplo";
const FACTS = {
  bookingId: "1eda59c1-3a1d-4527-990a-e1b47daa25ae",
  customerName: "Ana Teste",
  tourName: "Observação guiada",
  placeName: "Vila",
  guideName: "Caio Reis",
  startsAt: new Date("2027-01-16T01:30:00Z"), // 22h30 do dia 15, em Brasília
  people: 2,
  totalCents: 36000,
};

describe("o texto do e-mail", () => {
  it("a confirmação tem o essencial, no fuso da agência", () => {
    const { subject, text } = bookingEmail("booking_confirmed", FACTS, SITE, NOW);
    expect(subject).toBe("Reserva confirmada: Observação guiada");
    expect(text).toMatch(/^Olá, Ana!/);
    expect(text).toContain("Reserva: 1EDA59C1");
    expect(text).toContain("sexta-feira, 15 de janeiro, às 22:30");
    expect(text).toMatch(/R\$\s360,00, pago no dia/);
    expect(text).toContain("cancelar sem custo até quarta-feira, 13 de janeiro, às 22:30");
    expect(text).toContain(`${SITE}/trilha-celeste/conta/viagem?reserva=${FACTS.bookingId}`);
  });

  it("em cima da hora, não promete o cancelamento grátis", () => {
    const now = new Date("2027-01-15T12:00:00Z");
    const { text } = bookingEmail("booking_confirmed", FACTS, SITE, now);
    expect(text).not.toContain("sem custo até");
    expect(text).toContain("céu fechado");
  });

  it("o cancelamento diz que nada foi cobrado", () => {
    const { subject, text } = bookingEmail("booking_cancelled", FACTS, SITE, NOW);
    expect(subject).toBe("Reserva cancelada: Observação guiada");
    expect(text).toContain("Nada foi cobrado");
  });
});

it("espera cada vez mais entre as tentativas, e para na sexta", () => {
  const minutes = [1, 2, 3, 4, 5, 6].map((attempts) => {
    const next = nextAttempt(attempts, NOW);
    return next && (next.getTime() - NOW.getTime()) / 60_000;
  });
  expect(minutes).toEqual([1, 5, 30, 120, 720, null]);
});

it.each([
  ["booking_confirmed", "confirmed", true],
  ["booking_confirmed", "cancelled", false],
  ["booking_cancelled", "cancelled", true],
] as const)("%s, com a reserva %s", (kind, status, expected) => {
  expect(stillMakesSense(kind, status)).toBe(expected);
});
