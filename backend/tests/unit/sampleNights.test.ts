import { beforeEach, describe, expect, it, vi } from "vitest";
import { planDemoNights, planNights } from "../../src/domain/sampleNights.ts";

const addMissingNights = vi.hoisted(() => vi.fn());
vi.mock("../../src/lib/sampleNights.ts", () => ({ addMissingNights }));
vi.mock("../../src/lib/db.ts", () => ({ getDb: () => ({}) }));

describe("agenda de exemplo", () => {
  const nights = planNights("2026-12-24"); // quinta-feira

  it("vai de hoje até o trigésimo dia, no horário de Brasília", () => {
    expect(nights[0]).toEqual({
      tour: "observacao",
      guide: "caio@trilhaceleste.example",
      date: "2026-12-24",
      startsAt: new Date("2026-12-24T23:30:00Z"),
    });
    expect(nights.at(-1)?.date).toBe("2027-01-22");
  });

  it("nunca põe o mesmo guia em duas saídas na mesma noite", () => {
    const pairs = nights.map(({ guide, date }) => `${guide} ${date}`);
    expect(new Set(pairs).size).toBe(pairs.length);
  });
});

describe("renovar uma vez por dia", () => {
  let renew: typeof import("../../src/services/sampleNights.ts").renewSampleNights;

  beforeEach(async () => {
    vi.resetModules();
    addMissingNights.mockReset().mockResolvedValue(0);
    renew = (await import("../../src/services/sampleNights.ts")).renewSampleNights;
  });

  it("vários pedidos no mesmo dia conferem uma vez só", async () => {
    const morning = new Date("2026-12-24T12:00:00Z");
    await Promise.all([renew(morning), renew(morning)]);
    await renew(new Date("2026-12-25T02:59:00Z")); // 23h59 do dia 24 em Brasília
    expect(addMissingNights).toHaveBeenCalledTimes(1);

    await renew(new Date("2026-12-25T03:00:00Z")); // meia-noite: já é dia 25
    expect(addMissingNights).toHaveBeenCalledTimes(2);
  });

  it("se falha, não derruba a lista, e o próximo pedido tenta de novo", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    addMissingNights.mockRejectedValueOnce(new Error("banco fora do ar"));
    const now = new Date("2026-12-24T12:00:00Z");

    await expect(renew(now)).resolves.toBeUndefined();
    await renew(now);
    expect(addMissingNights).toHaveBeenCalledTimes(2);
  });
});

it.each(["2026-12-28", "2026-12-29", "2026-12-30", "2027-01-01", "2027-01-03"])(
  "na demonstração, o Caio sempre tem um grupo hoje: %s",
  (today) => {
    const his = planDemoNights(today).filter(
      ({ date, guide }) => date === today && guide.startsWith("caio"),
    );
    expect(his).toHaveLength(1);
  },
);
