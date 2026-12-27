import { describe, expect, it } from "vitest";
import { describeEvent } from "../../src/domain/audit.ts";
import { bookingEmail, stillMakesSense } from "../../src/domain/messages.ts";
import {
  answerBy,
  linkExpiry,
  linkProblem,
  nextStatus,
  nightCancelRefusal,
  type BookingEvent,
} from "../../src/domain/reschedule.ts";
import { BookingStatus } from "../../src/generated/prisma/enums.ts";

const NOW = new Date("2027-01-10T12:00:00Z");
const days = (n: number) => new Date(NOW.getTime() + n * 24 * 60 * 60 * 1000);

describe("os estados de uma reserva", () => {
  // O desenho de docs/modelo-de-dados.md, escrito de outro jeito: se um mudar, o outro reclama
  const ALLOWED = [
    "confirmed agency_moves awaiting_customer",
    "confirmed night_cancelled choose_date",
    "confirmed booking_cancelled cancelled",
    "awaiting_customer agency_moves awaiting_customer",
    "awaiting_customer night_cancelled choose_date",
    "awaiting_customer customer_accepts confirmed",
    "awaiting_customer customer_chooses confirmed",
    "awaiting_customer deadline_passes choose_date",
    "awaiting_customer booking_cancelled cancelled",
    "choose_date customer_chooses confirmed",
    "choose_date deadline_passes choose_date",
    "choose_date booking_cancelled cancelled",
  ];
  const EVENTS: BookingEvent[] = [
    "agency_moves",
    "night_cancelled",
    "customer_accepts",
    "customer_chooses",
    "deadline_passes",
    "booking_cancelled",
  ];

  it("só existem as passagens do desenho", () => {
    const found = Object.values(BookingStatus).flatMap((status) =>
      EVENTS.flatMap((event) => {
        const next = nextStatus(status, event);
        return next ? [`${status} ${event} ${next}`] : [];
      }),
    );
    expect(found.sort()).toEqual([...ALLOWED].sort());
  });
});

describe("o link", () => {
  const link = { expiresAt: linkExpiry(NOW), toNight: null, outcome: null };

  it("vale 7 dias", () => {
    expect(linkProblem(link, new Date(days(7).getTime() - 1))).toBeNull();
    expect(linkProblem(link, days(7))).toBe("expired");
  });

  it("ou até o passeio começar, o que vier primeiro", () => {
    const soon = { ...link, toNight: { startsAt: days(3) } };
    expect(answerBy(soon)).toEqual(days(3));
    expect(linkProblem(soon, days(3))).toBe("expired");
    expect(answerBy({ ...link, toNight: { startsAt: days(30) } })).toEqual(days(7));
  });

  it.each([
    ["accepted", "used"],
    ["chosen", "used"],
    ["cancelled", "used"],
    ["replaced", "replaced"],
    ["expired", "expired"],
  ] as const)("terminado como %s, diz %s", (outcome, problem) => {
    expect(linkProblem({ ...link, outcome }, NOW)).toBe(problem);
  });
});

describe("cancelar a noite", () => {
  const night = { status: "open" as const, startsAt: days(2) };
  const group = [
    { people: 4, customerId: "ana", checkedIn: false },
    { people: 2, customerId: "bia", checkedIn: false },
  ];
  const ask = (more: object) => nightCancelRefusal({ now: NOW, night, group, ...more });

  it("6 pessoas não cabem em 5 vagas, e cabem em 6", () => {
    expect(ask({ target: { freeSeats: 5, customerIds: [] } })).toBe("target_full");
    expect(ask({ target: { freeSeats: 6, customerIds: [] } })).toBeNull();
  });

  it("um cliente que já tem reserva na nova noite impede o grupo", () => {
    expect(ask({ target: { freeSeats: 20, customerIds: ["bia"] } })).toBe("target_repeated");
  });

  it("não vale para noite cancelada, que já começou ou com alguém que já chegou", () => {
    expect(ask({ night: { ...night, status: "cancelled" } })).toBe("closed");
    expect(ask({ night: { ...night, startsAt: NOW } })).toBe("closed");
    expect(ask({ group: [{ ...group[0], checkedIn: true }] })).toBe("checked_in");
  });

  it("sem noite nova, não importa onde o grupo cabe", () => {
    expect(ask({})).toBeNull();
    expect(ask({ target: "missing" })).toBe("target_not_found");
  });
});

describe("os e-mails", () => {
  const facts = {
    bookingId: "1eda59c1-3a1d-4527-990a-e1b47daa25ae",
    customerName: "Ana Teste",
    tourName: "Observação guiada",
    placeName: "Vila",
    guideName: "Caio Reis",
    startsAt: new Date("2027-01-23T01:30:00Z"),
    people: 2,
    totalCents: 36000,
    change: {
      from: new Date("2027-01-16T01:30:00Z"),
      reason: "sky" as const,
      answerBy: days(7),
      answerUrl: "https://site.exemplo/responder",
    },
  };
  const write = (kind: Parameters<typeof bookingEmail>[0]) =>
    bookingEmail(kind, facts, "https://site.exemplo", NOW).text;

  it("dizem a noite que caiu, o motivo, a nova e o prazo", () => {
    const text = write("night_moved");
    expect(text).toContain("noite de sexta-feira, 15 de janeiro: previsão de céu fechado");
    expect(text).toContain("suas 2 vagas em outra noite: sexta-feira, 22 de janeiro, às 22:30");
    expect(text).toContain("https://site.exemplo/responder");
    expect(text).toContain("Responda até domingo, 17 de janeiro");
    expect(write("night_cancelled")).toContain("Escolha outra noite");
    expect(write("reschedule_expired")).toContain("Fale com a agência");
  });

  it("um pedido já respondido não sai", () => {
    const user = { active: true, emailVerified: true };
    const sense = (
      kind: "night_moved" | "date_confirmed",
      status: "awaiting_customer" | "confirmed",
      waitsAnswer: boolean,
    ) => stillMakesSense({ kind, createdAt: NOW, user, booking: { status, waitsAnswer } }, NOW);
    expect(sense("night_moved", "awaiting_customer", true)).toBe(true);
    expect(sense("night_moved", "confirmed", false)).toBe(false);
    expect(sense("date_confirmed", "confirmed", false)).toBe(true);
  });
});

it("o registro diz o motivo e para onde o grupo foi", () => {
  const details = {
    tour: "Observação",
    date: "2027-01-15",
    reason: "rain" as const,
    movedTo: "2027-01-22",
    bookings: 3,
  };
  const say = (more: object) =>
    describeEvent({ kind: "night_cancelled", details: { ...details, ...more } });
  expect(say({})).toBe(
    "Cancelou a noite de 15/01, Observação: previsão de chuva forte. Moveu 3 reservas para 22/01",
  );
  expect(say({ movedTo: null, bookings: 1 })).toContain("Pediu outra data para 1 reserva");
  expect(say({ bookings: 0 })).toBe(
    "Cancelou a noite de 15/01, Observação: previsão de chuva forte",
  );
});
