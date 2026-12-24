import { execFileSync } from "node:child_process";
import { TEST_DATABASE_URL } from "./testDb.ts";

// Cria o banco de testes, se faltar, e aplica as migrações
export default function setup(): void {
  execFileSync(process.execPath, ["node_modules/prisma/build/index.js", "migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: ["ignore", "ignore", "inherit"],
  });
}
