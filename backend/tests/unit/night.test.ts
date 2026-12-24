import { describe, it, expect } from "vitest";
import { getNight } from "../../src/lib/night.js";

const RIO = [-22.9, -43.2];
const HOURS = 60 * 60 * 1000;

describe("getNight (janela escura e Lua)", () => {
  it("no Rio, a noite começa à noite e termina de madrugada", () => {
    const night = getNight("2026-12-05", ...RIO);

    // Rio é UTC-3: entre 19h e 21h locais = entre 22h e 24h UTC
    const startHourUtc = new Date(night.start).getUTCHours();
    expect(startHourUtc).toBeGreaterThanOrEqual(22);
    const length = (night.end - night.start) / HOURS;
    expect(length).toBeGreaterThan(6);
    expect(length).toBeLessThan(10);
  });

  it("Lua cheia (24/12/2026): quase toda acesa e no céu a noite toda", () => {
    const night = getNight("2026-12-24", ...RIO);

    expect(night.moonIllumination).toBeGreaterThan(0.95);
    expect(night.moonUpFraction).toBeGreaterThan(0.9);
  });

  it("Lua nova (09/12/2026): apagada e fora do céu", () => {
    const night = getNight("2026-12-09", ...RIO);

    expect(night.moonIllumination).toBeLessThan(0.05);
    expect(night.moonUpFraction).toBeLessThan(0.1);
  });

  it("perto do Polo Norte no verão não escurece: devolve null (sol da meia-noite)", () => {
    expect(getNight("2026-06-21", 69.65, 18.96)).toBeNull(); // Tromsø, Noruega
  });

  it("Londres no verão: sem escuridão total, usa a 'quase escuridão' e a noite é curta", () => {
    const night = getNight("2026-06-21", 51.5, -0.1);

    const length = (night.end - night.start) / HOURS;
    expect(length).toBeGreaterThan(2);
    expect(length).toBeLessThan(5);
  });
});
