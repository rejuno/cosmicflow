import { describe, it, expect } from "vitest";
import { setWithLimit } from "../../src/lib/cache.js";

describe("setWithLimit", () => {
  it("guarda o valor no Map", () => {
    const map = new Map();
    setWithLimit(map, "a", 1);
    expect(map.get("a")).toBe(1);
  });

  it("com 500 itens, remove o mais antigo antes de guardar o novo", () => {
    const map = new Map();
    for (let i = 0; i < 500; i++) setWithLimit(map, `item-${i}`, i);

    setWithLimit(map, "novo", 999);

    expect(map.size).toBe(500);
    expect(map.has("item-0")).toBe(false); // o mais antigo saiu
    expect(map.has("item-1")).toBe(true);
    expect(map.get("novo")).toBe(999);
  });
});
