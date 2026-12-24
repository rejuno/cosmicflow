/*
 * CLIENTE DO BANCO (PostgreSQL, pelo Prisma)
 * Quem chama diz o endereço: assim os testes nunca usam, por engano, o banco de verdade.
 */
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.ts";

export type Db = PrismaClient;

export function createDb(connectionString: string): Db {
  return new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
}
