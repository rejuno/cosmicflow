import "dotenv/config";
import { defineConfig } from "prisma/config";

// Vazio é aceito de propósito: gerar o código do Prisma não precisa de banco
const url = process.env.DATABASE_URL ?? "";

// O Neon oferece dois endereços. As migrações precisam do direto
if (url.includes("-pooler.")) {
  throw new Error(
    'DATABASE_URL tem o endereço errado do Neon. Desligue "Connection pooling" e copie de novo.',
  );
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: { url },
});
