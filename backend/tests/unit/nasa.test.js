import { describe, it, expect } from "vitest";
import { isValidApodDate, FIRST_APOD } from "../../src/lib/nasa.js";

describe("isValidApodDate", () => {
  it("aceita uma data válida dentro do período", () => {
    expect(isValidApodDate("2010-03-03")).toBe(true);
  });

  it("aceita o primeiro APOD da história", () => {
    expect(isValidApodDate(FIRST_APOD)).toBe(true);
  });

  it("recusa datas antes do primeiro APOD", () => {
    expect(isValidApodDate("1995-06-15")).toBe(false);
  });

  it("recusa datas no futuro", () => {
    expect(isValidApodDate("2999-01-01")).toBe(false);
  });

  it("recusa formatos errados", () => {
    expect(isValidApodDate("abc")).toBe(false);
    expect(isValidApodDate("03/03/2010")).toBe(false);
    expect(isValidApodDate("2010-3-3")).toBe(false);
  });

  it("recusa datas que não existem no calendário", () => {
    expect(isValidApodDate("2024-13-01")).toBe(false);
    expect(isValidApodDate("2024-02-30")).toBe(false);
    expect(isValidApodDate("2023-02-29")).toBe(false);
  });

  it("aceita 29 de fevereiro em ano bissexto", () => {
    expect(isValidApodDate("2024-02-29")).toBe(true);
  });
});