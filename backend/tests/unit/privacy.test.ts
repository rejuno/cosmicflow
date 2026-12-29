import { describe, expect, it } from "vitest";
import { erasedPerson, stillAhead } from "../../src/domain/privacy.ts";

const TODAY = "2027-01-15";

describe("uma viagem ainda impede apagar a conta", () => {
  it.each([
    ["confirmed", "2027-01-16", true],
    ["confirmed", "2027-01-15", true], // hoje: o guia precisa saber quem chega
    ["confirmed", "2027-01-14", false],
    ["awaiting_customer", "2027-01-20", true],
    ["choose_date", "2027-01-02", true], // a noite caiu, e a pessoa ainda escolhe outra
    ["cancelled", "2027-01-20", false],
  ])("%s em %s: %s", (status, tripDate, expected) => {
    expect(stillAhead({ status, tripDate }, TODAY)).toBe(expected);
  });
});

it("a conta apagada não guarda nada, e o e-mail não existe de verdade", () => {
  const { name, email, ...rest } = erasedPerson("abc");
  expect(name).toBe("Conta apagada");
  expect(email).toBe("apagada-abc@conta.invalid");
  expect(Object.values(rest).every((value) => value === null || value === false)).toBe(true);
});
