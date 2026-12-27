import { describe, expect, it } from "vitest";
import {
  dayOffProblem,
  guideSeesContacts,
  isOnStage,
  listPrep,
  reportOpen,
  stillAhead,
  summarizeNights,
} from "../../src/domain/fieldWork.ts";
import { planReports } from "../../src/domain/sampleNights.ts";
import { TOURS } from "../../src/domain/sampleData.ts";

const NOW = new Date("2027-01-08T23:30:00.000Z"); // 20h30 em Brasília
const open = (startsAt: string) => ({ status: "open" as const, startsAt: new Date(startsAt) });

describe("o material (regra 14)", () => {
  it("a astrofotografia leva tripé reserva e baterias extras", () => {
    const labels = listPrep("astrofoto", []).map(({ label }) => label);
    expect(labels).toEqual(expect.arrayContaining(["Tripé reserva", "Baterias extras"]));
    expect(labels).toContain("Kit de primeiros socorros");
  });

  it.each(TOURS.map(({ slug }) => slug))("%s tem itens próprios, sem repetir", (slug) => {
    const items = listPrep(slug, []).map(({ item }) => item);
    expect(items.length).toBeGreaterThan(5);
    expect(new Set(items).size).toBe(items.length);
  });

  it("um passeio novo leva o que vale para todos, e um item antigo não conta", () => {
    expect(listPrep("eclipse", ["radio", "telescope"]).filter(({ done }) => done)).toEqual([
      { item: "radio", label: "Celular carregado e rádio", done: true },
    ]);
  });
});

describe("a hora de cada coisa", () => {
  it("o relatório abre no minuto em que o passeio começa", () => {
    expect(reportOpen(open("2027-01-08T23:30:00.000Z"), NOW)).toBe(true);
    expect(reportOpen(open("2027-01-08T23:31:00.000Z"), NOW)).toBe(false);
    expect(reportOpen({ ...open("2027-01-07T23:30:00.000Z"), status: "cancelled" }, NOW)).toBe(
      false,
    );
  });

  it("depois de começar, não dá mais para trocar", () => {
    expect(stillAhead(open("2027-01-08T23:30:00.000Z"), NOW)).toBe(false);
    expect(stillAhead(open("2027-01-08T23:31:00.000Z"), NOW)).toBe(true);
  });

  it("a noite fica no início até uma hora depois de acabar", () => {
    const night = { ...open("2027-01-08T20:00:00.000Z"), durationMinutes: 151 };
    expect(isOnStage(night, NOW)).toBe(true);
    expect(isOnStage({ ...night, durationMinutes: 150 }, NOW)).toBe(false);
  });

  it("os telefones somem dois dias depois", () => {
    expect(guideSeesContacts("2027-01-07", NOW)).toBe(true);
    expect(guideSeesContacts("2027-01-06", NOW)).toBe(false);
  });

  it("a folga vai de amanhã até 180 dias", () => {
    expect(dayOffProblem("2027-01-08", NOW)).toBe("past");
    expect(dayOffProblem("2027-01-09", NOW)).toBeNull();
    expect(dayOffProblem("2027-07-07", NOW)).toBeNull();
    expect(dayOffProblem("2027-07-08", NOW)).toBe("too_far");
  });
});

describe("os números do guia", () => {
  const night = (report: object | null, ...marks: ["came" | "missed" | null, number][]) => ({
    report,
    bookings: marks.map(([attendance, people]) => ({ attendance, people })),
  });

  it("conta pessoas, e quem ninguém marcou fica fora da presença", () => {
    expect(
      summarizeNights([night({}, ["came", 3], ["missed", 1]), night(null, [null, 5])]),
    ).toEqual({ nights: 2, came: 3, presence: 0.75, toReport: 1 });
  });

  it("sem marca nenhuma, a presença fica em branco", () => {
    expect(summarizeNights([]).presence).toBeNull();
  });
});

it("nos dados de exemplo, a noite mais nova de cada guia fica sem relatório", () => {
  const nights = ["caio", "bia", "caio", "caio"].map((guideId, id) => ({ id, guideId }));
  expect(planReports(nights).map(({ night }) => night.id)).toEqual([0, 2]);
});
