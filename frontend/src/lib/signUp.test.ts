import { describe, expect, it } from "vitest";
import { checkSignUp, formatPhone } from "./signUp";

const GOOD = {
  name: "Ana Lima",
  birthDate: "2008-12-25",
  phone: "(61) 99999-0000",
  email: "ana@exemplo.com",
  password: "estrela123",
  repeatPassword: "estrela123",
  acceptedTerms: "on",
};
const wrong = (changes: object) => Object.keys(checkSignUp({ ...GOOD, ...changes }, "2026-12-25"));

describe("conferência do cadastro", () => {
  it("aceita tudo certo, inclusive quem faz 18 anos hoje", () => expect(wrong({})).toEqual([]));

  it.each([
    ["faz 18 só amanhã", { birthDate: "2008-12-26" }, ["birthDate"]],
    ["nasce no futuro", { birthDate: "2030-01-01" }, ["birthDate"]],
    ["senha sem número", { password: "estrelas", repeatPassword: "estrelas" }, ["password"]],
    ["senhas diferentes", { repeatPassword: "outra1234" }, ["repeatPassword"]],
    ["contato sem telefone", { emergencyContactName: "Rui" }, ["emergencyContactPhone"]],
    ["telefone sem contato", { emergencyContactPhone: "6133330000" }, ["emergencyContactName"]],
    ["sem aceitar as regras", { acceptedTerms: undefined }, ["acceptedTerms"]],
  ])("%s", (_, changes, fields) => expect(wrong(changes)).toEqual(fields));
});

it.each([
  ["6", "6"],
  ["619", "(61) 9"],
  ["6133330000", "(61) 3333-0000"],
  ["61999990000", "(61) 99999-0000"],
  ["(61) 99999-00001", "(61) 99999-0000"],
])("escreve o telefone %s como %s", (typed, shown) => expect(formatPhone(typed)).toBe(shown));
