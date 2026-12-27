import { expect, it } from "vitest";
import type { Booking } from "../services/types";
import { readChoice, withChoice } from "./bookingChoice";
import { bookingCode, countdown, packingItems, splitBookings } from "./bookings";
import { calendarFile } from "./calendarFile";
import { addMonths, monthDays } from "./month";

const booking = (date: string, status: Booking["status"] = "confirmed") =>
  ({ status, night: { date, startsAt: `${date}T23:30:00.000Z` } }) as Booking;

it("separa as próximas das anteriores, e a cancelada vai para as anteriores", () => {
  const [past, today, later, cancelled] = [
    booking("2026-12-20"),
    booking("2026-12-25"),
    booking("2027-01-05"),
    booking("2027-01-02", "cancelled"),
  ];
  expect(splitBookings([later, past, cancelled, today], "2026-12-25")).toEqual({
    next: [today, later],
    previous: [cancelled, past],
  });
});

it("quem ainda escolhe a data fica nas próximas, mesmo com a noite antiga já passada", () => {
  const choosing = booking("2026-12-20", "choose_date");
  expect(splitBookings([choosing], "2026-12-25")).toEqual({ next: [choosing], previous: [] });
});

it("o código é curto e em maiúsculas", () => {
  expect(bookingCode("7f6f0f0e-0000-4000-8000-000000000001")).toBe("7F6F0F0E");
});

it("a escolha vai e volta pelo endereço", () => {
  const choice = { tour: "observacao", date: "2026-12-26", people: 2 };
  const address = withChoice("/trilha-celeste/entrar", choice);
  expect(readChoice(new URLSearchParams(address.split("?")[1]))).toEqual(choice);
  expect(withChoice("/trilha-celeste/entrar", null)).toBe("/trilha-celeste/entrar");
});

it.each([
  "",
  "passeio=nada&noite=2026-12-26&pessoas=2",
  "passeio=observacao&noite=//outro.site&pessoas=2",
  "passeio=observacao&noite=2026-12-26&pessoas=9",
  "passeio=observacao&noite=2026-12-26&pessoas=1.5",
  "passeio=observacao&noite=2026-12-26",
])("uma escolha estranha (%s) é ignorada", (query) => {
  expect(readChoice(new URLSearchParams(query))).toBeNull();
});

it.each([
  ["2026-12-24", null],
  ["2026-12-25", "É hoje"],
  ["2026-12-26", "É amanhã"],
  ["2027-01-02", "Faltam 8 dias"],
])("a contagem para %s", (date, text) => {
  expect(countdown(date, "2026-12-25")).toBe(text);
});

it("a lista do que levar sai do texto do passeio", () => {
  expect(packingItems("Casaco, lanterna com luz vermelha e repelente.")).toEqual([
    "Casaco",
    "Lanterna com luz vermelha",
    "Repelente",
  ]);
});

it("o arquivo da agenda usa UTC e protege as vírgulas", () => {
  const file = calendarFile(
    {
      id: "r1",
      title: "Observação",
      place: "Centro, Alto Paraíso; GO",
      description: "Levar: casaco, repelente",
      start: "2027-01-15T23:30:00.000Z",
      end: "2027-01-16T02:00:00.000Z",
    },
    "2026-12-25T12:00:00.000Z",
  );
  expect(file).toContain("DTSTART:20270115T233000Z\r\nDTEND:20270116T020000Z\r\n");
  expect(file).toContain("LOCATION:Centro\\, Alto Paraíso\\; GO\r\n");
});

it("o calendário sabe onde o mês começa e quantos dias tem", () => {
  expect(monthDays("2026-12")).toMatchObject({ blanks: 2 }); // terça-feira
  expect(monthDays("2028-02").days).toHaveLength(29);
  expect(addMonths("2026-12", 1)).toBe("2027-01");
  expect(addMonths("2026-01", -1)).toBe("2025-12");
});
