import { describe, expect, it } from "vitest";
import { fillWeeks, periodRange, weekRange } from "../../src/domain/finance.ts";

describe("períodos do financeiro", () => {
  it.each([
    ["month", "2027-02-10", "2027-02-01", "2027-02-28"],
    ["last_month", "2027-01-01", "2026-12-01", "2026-12-31"],
    ["last_month", "2028-03-31", "2028-02-01", "2028-02-29"],
    ["last_60_days", "2027-01-15", "2026-11-16", "2027-01-15"],
    ["next_30_days", "2026-12-27", "2026-12-27", "2027-01-26"],
  ] as const)("%s, em %s", (period, today, from, to) => {
    expect(periodRange(period, today)).toEqual({ from, to });
  });

  // domingo é o último dia da semana, e não o primeiro
  it.each(["2026-12-21", "2026-12-24", "2026-12-27"])("a semana de %s começa dia 21", (today) => {
    expect(weekRange(today)).toEqual({ from: "2026-11-02", to: "2027-01-17" });
  });

  it("uma semana sem reservas aparece com zero", () => {
    const today = "2026-12-27";
    const money = { receivedCents: 100, toCheckCents: 20, forecastCents: 3 };
    const weeks = fillWeeks([{ from: "2026-12-21", ...money }], weekRange(today), today);
    expect(weeks).toHaveLength(11);
    expect(weeks.filter(({ current }) => current)).toEqual([
      { from: "2026-12-21", to: "2026-12-27", current: true, ...money },
    ]);
    expect(weeks[0]).toMatchObject({ receivedCents: 0, toCheckCents: 0, forecastCents: 0 });
  });
});
