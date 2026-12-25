import { describe, expect, it } from "vitest";
import { addMinutes, formatDuration, formatHour } from "./format";
import { moonHint } from "./moon";

describe("horários do roteiro", () => {
  it("soma os minutos à saída, mesmo passando da meia-noite", () => {
    const departure = "2026-12-27T00:00:00.000Z"; // 21h em Brasília
    expect(formatHour(departure)).toBe("21h");
    expect(formatHour(addMinutes(departure, 30))).toBe("21h30");
    expect(formatHour(addMinutes(departure, 240))).toBe("1h");
  });

  it("escreve a duração como se fala", () => {
    expect([20, 60, 125, 150].map(formatDuration)).toEqual(["20min", "1h", "2h05", "2h30"]);
  });
});

describe("dica da Lua", () => {
  it("quanto mais iluminada, mais ela atrapalha", () => {
    expect(moonHint(0)).toBe("Ótima para ver a Via Láctea");
    expect(moonHint(0.25)).toBe("A Lua atrapalha um pouco");
    expect(moonHint(0.5)).toBe("A Lua clareia muito o céu");
  });
});
