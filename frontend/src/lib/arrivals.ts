/*
 * A CHEGADA SEM SINAL (decisão 0022): cada marca é guardada no celular antes de ser enviada, e só
 * sai daqui quando o servidor responde. Guardamos o número da reserva e a marca, nunca nome ou
 * telefone. Mandar de novo não repete nada: o servidor reconhece a marca que já tem.
 */
import { ApiError } from "../services/api";
import type { Attendance } from "../services/types";

export type Arrival = { bookingId: string; attendance: Attendance; at: number };
type State = {
  queue: Arrival[];
  problem: "no_signal" | "signed_out" | null;
  refused: Record<string, string>; // o que o servidor não aceitou, por reserva
};

const isArrival = (value: unknown): value is Arrival => {
  const { bookingId, attendance, at } = (value ?? {}) as Partial<Arrival>;
  return (
    typeof bookingId === "string" &&
    (attendance === "came" || attendance === "missed") &&
    typeof at === "number"
  );
};
const same = (a: Arrival, b: Arrival) =>
  a.bookingId === b.bookingId && a.at === b.at && a.attendance === b.attendance;

// 4xx: mandar de novo não muda a resposta. As exceções são muitos pedidos e a entrada vencida
const isFinal = (status: number) => status >= 400 && status < 500 && status !== 429;

export function openArrivals(key: string) {
  // O que está no aparelho é o que vale: outra aba pode ter marcado também
  function read(): Arrival[] {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
      return Array.isArray(saved) ? saved.filter(isArrival) : [];
    } catch {
      return state?.queue ?? []; // sem acesso ao armazenamento, vale o que está na memória
    }
  }
  let state: State | undefined;
  state = { queue: read(), problem: null, refused: {} };
  let running = false;
  const listeners = new Set<() => void>();

  function change(next: Partial<State>): void {
    state = { ...state!, ...next };
    listeners.forEach((listener) => listener());
  }
  function save(queue: Arrival[]): void {
    try {
      if (queue.length > 0) localStorage.setItem(key, JSON.stringify(queue));
      else localStorage.removeItem(key);
    } catch {
      // Aba anônima ou aparelho cheio: segue na memória
    }
    change({ queue });
  }
  const refresh = (event: StorageEvent) => {
    if (event.key === key) change({ queue: read() });
  };

  return {
    get: () => state!,
    subscribe(listener: () => void) {
      if (listeners.size === 0) window.addEventListener("storage", refresh);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener("storage", refresh);
      };
    },
    // Mudou de ideia antes de enviar: só a última marca vale
    mark(bookingId: string, attendance: Attendance) {
      const refused = { ...state!.refused };
      delete refused[bookingId];
      change({ refused });
      const others = read().filter((arrival) => arrival.bookingId !== bookingId);
      save([...others, { bookingId, attendance, at: Date.now() }]);
    },
    // Uma por vez, na ordem em que foram marcadas. Sem sinal, para e espera a próxima chamada
    async send(deliver: (arrival: Arrival) => Promise<void>): Promise<void> {
      if (running) return;
      running = true;
      try {
        for (let next = read()[0]; next; next = read()[0]) {
          const current = next;
          try {
            await deliver(current);
            change({ problem: null });
          } catch (error) {
            const status = error instanceof ApiError ? error.status : 0;
            if (status === 401) return change({ problem: "signed_out" });
            if (!isFinal(status)) return change({ problem: "no_signal" });
            const refused = { ...state!.refused, [current.bookingId]: (error as Error).message };
            change({ refused, problem: null });
          }
          // Só tira a que foi enviada: a pessoa pode ter marcado outra coisa enquanto isso
          save(read().filter((arrival) => !same(arrival, current)));
        }
      } finally {
        running = false;
      }
    },
  };
}
export type Arrivals = ReturnType<typeof openArrivals>;
