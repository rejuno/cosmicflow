import { expect, it } from "vitest";
import { changesBetween, describeEvent } from "../../src/domain/audit.ts";

const plain = (text: string) => text.replace(/\u00a0/g, " ");

it("escreve o que mudou, com os valores de antes e de depois", () => {
  const changes = changesBetween([
    { field: "price", from: 18000, to: 25000 },
    { field: "usualSeats", from: 10, to: 10 },
    { field: "summary", from: "antes", to: "depois" },
  ]);
  expect(changes).toHaveLength(2);
  const text = describeEvent({ kind: "tour_changed", details: { tour: "Observação", changes } });
  expect(plain(text)).toBe("Mudou o passeio Observação: preço de R$ 180 para R$ 250 e o resumo");
});

it("diz quais noites foram abertas", () => {
  const dates = ["2027-01-15", "2027-01-22", "2027-02-05"];
  const details = { tour: "Observação", guide: "Bia Santos", dates };
  expect(describeEvent({ kind: "nights_opened", details })).toBe(
    "Abriu 3 noites de Observação, com Bia Santos: 15/01, 22/01 e 05/02",
  );
});
