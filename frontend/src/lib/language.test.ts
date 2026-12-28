import { describe, expect, it } from "vitest";
import { linksIn } from "../content/links";
import { toursIn } from "../content/tours";
import { FORMATS } from "./formatIn";
import { inBothLanguages, languageOf } from "./language";

describe("O idioma sai do endereço", () => {
  it.each([
    ["/trilha-celeste", "pt"],
    ["/trilha-celeste/en", "en"],
    ["/trilha-celeste/en/", "en"],
    ["/trilha-celeste/en/tours/observacao", "en"],
    ["/trilha-celeste/entrar", "pt"], // começa com "en", mas é a tela de login
  ])("%s está em %s", (address, language) => {
    expect(languageOf(address)).toBe(language);
  });

  it("acha a mesma página no outro idioma, também com barra no fim", () => {
    const tour = {
      pt: "/trilha-celeste/passeios/observacao",
      en: "/trilha-celeste/en/tours/observacao",
    };
    expect(inBothLanguages(tour.pt)).toEqual(tour);
    expect(inBothLanguages(`${tour.en}/`)).toEqual(tour);
    expect(inBothLanguages("/trilha-celeste/en/")?.pt).toBe("/trilha-celeste");
  });

  it("login, reserva e sistema existem só em português", () => {
    for (const address of ["entrar", "reservar", "conta", "conta/viagens"])
      expect(inBothLanguages(`/trilha-celeste/${address}`)).toBeNull();
  });

  it("em inglês, os links do site mudam e os do sistema continuam os mesmos", () => {
    const [pt, en] = [linksIn("pt"), linksIn("en")];
    expect(en.chooseNight("observacao", "2027-01-02")).toBe(
      "/trilha-celeste/en/tours/observacao?noite=2027-01-02#reservar",
    );
    expect(en.contact).toBe("/trilha-celeste/en/about#contato");
    expect(en.book).toBe(pt.book);
  });

  it("todo passeio tem os mesmos campos nos dois idiomas", () => {
    const [pt, en] = [toursIn("pt"), toursIn("en")];
    expect(en.map(({ slug }) => slug)).toEqual(pt.map(({ slug }) => slug));
    en.forEach((tour, i) => {
      expect(Object.keys(tour).sort()).toEqual(Object.keys(pt[i]).sort());
      expect(tour.schedule).toHaveLength(pt[i].schedule.length);
      expect(tour.name).not.toBe(pt[i].name);
    });
  });
});

describe("Datas, horas e preços em inglês", () => {
  const { en } = FORMATS;
  it("usa o formato em inglês, no horário de Brasília e em reais", () => {
    expect(en.longDate("2027-01-02")).toBe("Saturday, January 2");
    expect(en.time("2027-01-02T23:30:00.000Z")).toBe("8:30 PM");
    expect(en.price(18000)).toBe("R$180");
    expect(en.price(19990)).toBe("R$199.90");
    expect(en.score(8)).toBe("8.0");
  });
  it("escreve a duração sem sobras", () => {
    expect([en.duration(20), en.duration(120), en.duration(150)]).toEqual([
      "20min",
      "2h",
      "2h 30min",
    ]);
  });
});
