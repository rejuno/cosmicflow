import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";
import { defineConfig, globalIgnores } from "eslint/config";

export default defineConfig([
  globalIgnores(["src/generated"]),
  {
    files: ["**/*.{js,ts}"],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: { globals: globals.node },
    rules: {
      // Um "_" no começo avisa que o parâmetro existe só porque o Express exige
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  {
    // Tudo passa por lib/log.ts, que põe o número do pedido em cada linha
    files: ["src/**"],
    ignores: ["src/lib/log.ts"],
    rules: { "no-console": "error" },
  },
  {
    // O filtro por cópia dos dados fica em um lugar só: quem esquece dele não passa no lint
    files: ["src/routes/**", "src/services/**", "src/lib/catalog.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["**/lib/db.ts", "./db.ts"],
              importNames: ["getDb"],
              message: "Use workspaceDb(workspaceId), de lib/workspaces.ts.",
            },
          ],
        },
      ],
    },
  },
]);
