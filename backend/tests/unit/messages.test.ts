import { describe, expect, it } from "vitest";
import {
  accountEmail,
  teamEmail,
  bookingEmail,
  nextAttempt,
  stillMakesSense,
} from "../../src/domain/messages.ts";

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

  it("o aviso de horário novo só oferece o cancelamento grátis dentro do prazo", () => {
    const { subject, text } = bookingEmail("night_changed", FACTS, SITE, NOW);
    expect(subject).toBe("Novo horário: Observação guiada");
    expect(text).toContain("Agora ele começa sexta-feira, 15 de janeiro, às 22:30");
    expect(text).toContain("Cancele sem custo até");
    const late = bookingEmail("night_changed", FACTS, SITE, new Date("2027-01-15T12:00:00Z"));
    expect(late.text).not.toContain("Cancele sem custo");
    expect(late.text).toContain("Fale com a agência");
  });
});

it("espera cada vez mais entre as tentativas, e para na sexta", () => {
  const minutes = [1, 2, 3, 4, 5, 6].map((attempts) => {
    const next = nextAttempt(attempts, NOW);
    return next && (next.getTime() - NOW.getTime()) / 60_000;
  });
  expect(minutes).toEqual([1, 5, 30, 120, 720, null]);
});

describe("a mensagem ainda faz sentido?", () => {
  const user = { id: "caio", active: true, emailVerified: false };
  const base = { createdAt: NOW, user, booking: null, night: null, swap: null };
  const later = (minutes: number) => new Date(NOW.getTime() + minutes * 60_000);

  it.each([
    ["booking_confirmed", "confirmed", true],
    ["booking_confirmed", "cancelled", false],
    ["booking_cancelled", "cancelled", true],
    ["night_changed", "confirmed", true],
    ["night_changed", "cancelled", false],
  ] as const)("%s, com a reserva %s", (kind, status, expected) => {
    expect(stillMakesSense({ ...base, kind, booking: { status } }, NOW)).toBe(expected);
  });

  it("o link da senha não sai depois de uma hora, nem para quem perdeu o acesso", () => {
    const reset = { ...base, kind: "password_reset" as const };
    expect(stillMakesSense(reset, later(59))).toBe(true);
    expect(stillMakesSense(reset, later(60))).toBe(false);
    expect(stillMakesSense({ ...reset, user: { ...user, active: false } }, NOW)).toBe(false);
  });

  const night = { status: "open" as const, startsAt: later(60), guideId: "caio" };
  it("o pedido de troca não sai depois de respondido", () => {
    const asked = { ...base, night, kind: "swap_requested" as const };
    expect(stillMakesSense({ ...asked, swap: { waiting: true } }, NOW)).toBe(true);
    expect(stillMakesSense({ ...asked, swap: { waiting: false } }, NOW)).toBe(false);
  });

  it("a noite nova só é anunciada a quem ainda vai guiar", () => {
    const assigned = { ...base, kind: "night_assigned" as const };
    expect(stillMakesSense({ ...assigned, night }, NOW)).toBe(true);
    expect(stillMakesSense({ ...assigned, night: { ...night, guideId: "bia" } }, NOW)).toBe(false);
  });

  it("a noite que mudou é notícia mesmo cancelada, até a hora de começar", () => {
    const cancelled = { ...night, status: "cancelled" as const };
    const updated = { ...base, kind: "night_updated" as const, night: cancelled };
    expect(stillMakesSense(updated, NOW)).toBe(true);
    expect(stillMakesSense(updated, later(60))).toBe(false);
  });

  it("não pede para confirmar um e-mail já confirmado", () => {
    const confirm = { ...base, kind: "email_confirmation" as const };
    expect(stillMakesSense(confirm, later(600))).toBe(true);
    const done = { ...user, emailVerified: true };
    expect(stillMakesSense({ ...confirm, user: done }, NOW)).toBe(false);
  });
});

describe("os avisos da equipe", () => {
  const facts = {
    name: "Caio Reis",
    tourName: "Observação guiada no cerrado",
    startsAt: new Date("2027-01-09T23:30:00.000Z"),
    nightUrl: `${SITE}/noite`,
    now: "yours" as const,
  };

  it("o pedido leva o motivo e o caminho para responder", () => {
    const { subject, text } = teamEmail("swap_requested", {
      ...facts,
      asker: "Bia Santos",
      reason: "Tenho uma prova",
    });
    expect(subject).toContain("Bia Santos pediu troca");
    expect(text).toContain("Motivo: Tenho uma prova");
    expect(text).toContain(facts.nightUrl);
  });

  it.each([
    ["yours", "O horário mudou"],
    ["not_yours", "Outra pessoa vai guiar"],
    ["cancelled", "A agência cancelou"],
  ] as const)("a mudança conta como a noite ficou: %s", (now, expected) => {
    expect(teamEmail("night_updated", { ...facts, now }).text).toContain(expected);
  });
});

it("o código do link vai depois do #, que não chega aos registros de acesso", () => {
  const { text } = accountEmail("password_reset", "Ana Teste", SITE, "segredo");
  expect(text).toContain(`${SITE}/trilha-celeste/nova-senha#codigo=segredo\n`);
  const invite = accountEmail("team_invite", "Lia Teste", SITE, "segredo").text;
  expect(invite).toContain(`${SITE}/trilha-celeste/nova-senha#convite&codigo=segredo`);
  expect(accountEmail("password_changed", "Ana Teste", SITE).text).not.toContain("codigo");
});
