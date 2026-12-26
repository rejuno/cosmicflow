/*
 * O REGISTRO DO SERVIDOR: o único lugar que escreve no console.
 * Tudo o que é escrito durante um pedido começa com o número dele. Assim, com o número em mãos,
 * dá para juntar as linhas de um mesmo pedido.
 */
import { AsyncLocalStorage } from "node:async_hooks";

// Acompanha cada pedido, mesmo depois de um await: ninguém precisa passar o número adiante
const current = new AsyncLocalStorage<string | undefined>();

export const insideRequest = (id: string, work: () => void): void => current.run(id, work);

// Para o que continua depois da resposta, como o carteiro: não pertence a pedido nenhum
export const outsideRequest = <T>(work: () => T): T => current.run(undefined, work);

function line(message: string): string {
  const id = current.getStore();
  return id ? `[${id}] ${message}` : message;
}

// Nunca passe dados de uma pessoa (nome, e-mail, localização) nem links secretos
export const log = {
  info: (message: string, ...details: unknown[]) => console.log(line(message), ...details),
  error: (message: string, ...details: unknown[]) => console.error(line(message), ...details),
};
