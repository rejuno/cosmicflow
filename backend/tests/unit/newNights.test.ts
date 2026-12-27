import { describe, expect, it } from "vitest";
import { isNightTime, planWeeks, startOf } from "../../src/domain/newNights.ts";

const NOW = new Date("2026-12-26T23:00:00Z"); // 20h em Brasília
const plan = (date: string, time = "20:30", weeks = 1) =>
  planWeeks({ date, time, weeks, now: NOW });

describe("as datas de uma noite que se repete", () => {
  it("mantém o dia da semana e o horário, mesmo na virada do ano", () => {
    const { nights, problem } = plan("2026-12-28", "20:30", 3);
    expect(problem).toBeNull();
    expect(nights.map(({ date }) => date)).toEqual(["2026-12-28", "2027-01-04", "2027-01-11"]);
    expect(nights[2]?.startsAt).toEqual(new Date("2027-01-11T23:30:00Z"));
  });

  it("depois da meia-noite, o relógio está no dia seguinte e a noite é a mesma", () => {
    expect(startOf("2026-12-28", "01:00")).toEqual(new Date("2026-12-29T04:00:00Z"));
  });

  it.each([
    ["mais tarde, hoje", "2026-12-26", "20:01", 1, null],
    ["agora mesmo", "2026-12-26", "20:00", 1, "past"],
    ["ontem", "2026-12-25", "20:30", 12, "past"],
    ["a 180 dias", "2027-06-24", "20:30", 1, null],
    ["a 181 dias", "2027-06-25", "20:30", 1, "too_far"],
    ["a última semana passa do limite", "2027-06-24", "20:30", 2, "too_far"],
  ])("%s", (_name, date, time, weeks, problem) => {
    expect(plan(date, time, weeks).problem).toBe(problem);
  });
});

it.each([
  ["16:59", false],
  ["17:00", true],
  ["04:59", true],
  ["05:00", false],
  ["08:30", false],
])("%s é hora de ver estrelas? %s", (time, expected) => {
  expect(isNightTime(time)).toBe(expected);
});
