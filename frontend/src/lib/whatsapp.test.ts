import { expect, it } from "vitest";
import { TOURS } from "../content/tours";
import { MESSAGE_SIZE, TEMPLATES, whatsappLink } from "./whatsapp";

it.each([
  ["(61) 99999-0001", "5561999990001"],
  ["61 3333-0001", "556133330001"],
  ["+55 61 99999-0001", "5561999990001"],
  ["+351 912 345 678", "351912345678"],
  ["", ""],
])("o número %s vira %s", (phone, number) => {
  expect(whatsappLink(phone, "Oi")).toBe(`https://wa.me/${number}?text=Oi`);
});

it("o texto vai inteiro, com acento e com &", () => {
  const text = "Olá & até já?\nÀs 20h30";
  expect(new URL(whatsappLink("", text)).searchParams.get("text")).toBe(text);
});

it("os modelos cabem no recado", () => {
  for (const { name, meeting } of TOURS) {
    const facts = {
      guide: "Maximiliano",
      tour: name,
      hour: "20h30",
      meeting: `${meeting.place}. ${meeting.text}`,
    };
    for (const { write } of TEMPLATES) {
      expect(write(facts).length).toBeLessThanOrEqual(MESSAGE_SIZE);
    }
  }
});
