import { expect, it } from "vitest";
import type { Booking } from "../services/types";
import { readChoice, withChoice } from "./bookingChoice";
import { bookingCode, splitBookings } from "./bookings";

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
