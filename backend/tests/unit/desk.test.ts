import { describe, expect, it } from "vitest";
import { attendanceRefusal, receiveRefusal, summarize } from "../../src/domain/checkIn.ts";
import { moneyCell, toCsv } from "../../src/domain/csv.ts";
import { normalizeSearch } from "../../src/domain/search.ts";

const base = {
  now: new Date("2027-01-15T15:00:00-03:00"),
  nightDate: "2027-01-15",
  status: "confirmed" as const,
  attendance: null,
  paid: false,
};
const at = (time: string) => ({ ...base, now: new Date(time) });

describe("receber no local", () => {
  it.each([
    ["na véspera, às 23h59", at("2027-01-14T23:59:00-03:00"), "too_early"],
    ["à meia-noite do dia do passeio", at("2027-01-15T00:00:00-03:00"), null],
    ["dias depois", at("2027-02-01T12:00:00-03:00"), null],
    ["já paga", { ...base, paid: true }, "paid"],
    ["quem faltou", { ...base, attendance: "missed" as const }, "missed"],
    ["quem já chegou", { ...base, attendance: "came" as const }, null],
    ["cancelada", { ...base, status: "cancelled" as const }, "not_confirmed"],
  ])("%s", (_name, situation, answer) => {
    expect(receiveRefusal(situation)).toBe(answer);
  });
});

describe("marcar presença", () => {
  const paid = { ...base, paid: true };
  it.each([
    ["chegada", base, "came" as const, null],
    ["falta", base, "missed" as const, null],
    ["falta de quem pagou", paid, "missed" as const, "paid"],
    ["apagar a presença de quem pagou", paid, null, "paid"],
    ["na véspera", at("2027-01-14T12:00:00-03:00"), "came" as const, "too_early"],
  ])("%s", (_name, situation, wanted, answer) => {
    expect(attendanceRefusal(situation, wanted)).toBe(answer);
  });
});

it("a ficha soma o que foi pago e separa quem veio de quem faltou", () => {
  const visit = (day: string, extra: object = {}) => ({
    status: "confirmed" as const,
    attendance: null,
    payments: [],
    night: { nightDate: new Date(day), startsAt: new Date(`${day}T23:30:00Z`) },
    ...extra,
  });
  const bookings = [
    visit("2027-01-05", { attendance: "came", payments: [{ amountCents: 36000 }] }),
    visit("2027-01-08", { attendance: "missed" }),
    visit("2027-01-10", { status: "cancelled" }),
    visit("2027-01-22"),
    visit("2027-01-20", { status: "cancelled" }),
  ];
  expect(summarize(bookings, base.now)).toEqual({
    trips: 1,
    missed: 1,
    paidCents: 36000,
    lastTrip: "2027-01-05",
    nextTrip: "2027-01-22",
  });
});

describe("a planilha", () => {
  it.each(["=1+1", "+55 61", "-2", "@soma", "  =1", "\t=1", "\r=1", "＝1"])(
    "%j vira texto, e não fórmula",
    (text) => {
      expect(toCsv([[text]])).toBe(`\uFEFF"'${text}"\r\n`);
    },
  );

  it("aspas, ponto e vírgula e quebra de linha ficam dentro da célula", () => {
    expect(toCsv([['Ana "Nina"; Souza\n=1', 2, null]])).toBe(
      '\uFEFF"Ana ""Nina""; Souza\n=1";2;""\r\n',
    );
  });

  it("o dinheiro sai com vírgula", () => {
    expect([moneyCell(36050), moneyCell(0)]).toEqual(["360,50", "0,00"]);
  });
});

it.each([
  [" José ", "jose"],
  ["CONCEIÇÃO", "conceicao"],
  ["(61) 99999-0001", "61999990001"],
  ["ana@exemplo.com", "ana@exemplo.com"],
])("a busca por %j vira %j", (typed, text) => {
  expect(normalizeSearch(typed)).toBe(text);
});
