import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Vazio é aceito de propósito: gerar o código do Prisma não precisa de banco
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
