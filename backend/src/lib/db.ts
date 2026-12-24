/*
 * CLIENTE DO BANCO (PostgreSQL, pelo Prisma)
 * Quem chama diz o endereço: assim os testes nunca usam, por engano, o banco de verdade.
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";

export type Db = PrismaClient;

// O banco online dorme sem uso. Esperamos ele acordar, mas não para sempre
const CONNECT_TIMEOUT_MS = 15_000;

export function createDb(connectionString: string): Db {
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString, connectionTimeoutMillis: CONNECT_TIMEOUT_MS }),
  });
}
