import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "../services/api";
import { openArrivals, type Arrival } from "./arrivals";

const KEY = "trilha.arrivals.teste";
const names = (list: Arrival[]) => list.map(({ bookingId, attendance }) => [bookingId, attendance]);

describe("chegadas guardadas no celular", () => {
  beforeEach(() => localStorage.clear());

  it("sem sinal, guarda e envia depois, mesmo se a página for fechada", async () => {
    const before = openArrivals(KEY);
    before.mark("b1", "came");
    before.mark("b2", "missed");
    await before.send(() => Promise.reject(new TypeError("Failed to fetch")));
    expect(before.get().problem).toBe("no_signal");

    const sent: Arrival[] = [];
    const after = openArrivals(KEY);
    await after.send(async (arrival) => void sent.push(arrival));
    expect(names(sent)).toEqual([
      ["b1", "came"],
      ["b2", "missed"],
    ]);
    expect(after.get().queue).toEqual([]);
    expect(localStorage.getItem(KEY)).toBeNull();
  });

  it("não guarda nome nem telefone", () => {
    openArrivals(KEY).mark("b1", "came");
    const [saved] = JSON.parse(localStorage.getItem(KEY)!) as object[];
    expect(Object.keys(saved!).sort()).toEqual(["at", "attendance", "bookingId"]);
  });

  it("mudou de ideia: só a última marca é enviada", async () => {
    const arrivals = openArrivals(KEY);
    arrivals.mark("b1", "missed");
    arrivals.mark("b1", "came");
    const deliver = vi.fn(async () => {});
    await arrivals.send(deliver);
    expect(deliver).toHaveBeenCalledOnce();
    expect(deliver).toHaveBeenCalledWith(expect.objectContaining({ attendance: "came" }));
  });

  it("a marca feita durante o envio não se perde", async () => {
    const arrivals = openArrivals(KEY);
    const sent: string[] = [];
    arrivals.mark("b1", "missed");
    await arrivals.send(async ({ attendance }) => {
      sent.push(attendance);
      if (sent.length === 1) arrivals.mark("b1", "came");
    });
    expect(sent).toEqual(["missed", "came"]);
  });

  it("o que o servidor recusa sai da fila, e a pessoa vê o motivo", async () => {
    const arrivals = openArrivals(KEY);
    arrivals.mark("b1", "came");
    arrivals.mark("b2", "came");
    await arrivals.send(async ({ bookingId }) => {
      if (bookingId === "b1") throw new ApiError(409, "A noite foi cancelada.");
    });
    expect(arrivals.get().queue).toEqual([]);
    expect(arrivals.get().refused).toEqual({ b1: "A noite foi cancelada." });
  });

  it.each([
    [401, "signed_out"],
    [429, "no_signal"],
    [503, "no_signal"],
  ])("com a resposta %i, a marca continua guardada", async (status, problem) => {
    const arrivals = openArrivals(KEY);
    arrivals.mark("b1", "came");
    await arrivals.send(() => Promise.reject(new ApiError(status, "Não deu")));
    expect(arrivals.get().queue).toHaveLength(1);
    expect(arrivals.get().problem).toBe(problem);
  });

  it.each(["isto não é JSON", "{}", '[{"bookingId":1}]'])(
    "ignora o que está estragado: %s",
    (bad) => {
      localStorage.setItem(KEY, bad);
      expect(openArrivals(KEY).get().queue).toEqual([]);
    },
  );
});
