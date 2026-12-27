import { describe, expect, it } from "vitest";
import { checkVariables, explainDbError } from "../../scripts/check-setup.ts";

const GOOD = {
  DATABASE_URL: "postgresql://ana:senha-secreta@localhost:5432/trilha",
  ASTRONOMY_API_KEY: "Basic chave-secreta",
  TRANSLATE_SCRIPT_URL: "https://script.google.com/macros/s/id-secreto/exec",
  ALLOWED_ORIGINS: "http://localhost:5173",
  BETTER_AUTH_SECRET: "chave-secreta-com-mais-de-trinta-e-duas-letras",
  MAILPIT_URL: "http://localhost:8025",
  JOB_SECRET: "chave-secreta-com-mais-de-trinta-e-duas-letras",
};

const statuses = (env: NodeJS.ProcessEnv) => checkVariables(env).map((c) => c.status);

describe("checkVariables", () => {
  it("aprova tudo preenchido", () => {
    expect(statuses(GOOD)).toEqual(["ok", "ok", "ok", "ok", "ok", "ok", "ok"]);
  });

  it("sem nada, só o mapa, a tradução, o Mailpit e o robô são opcionais", () => {
    expect(statuses({})).toEqual([
      "error",
      "optional",
      "optional",
      "error",
      "error",
      "optional",
      "optional",
    ]);
  });

  it.each([
    ["banco sem postgresql://", { DATABASE_URL: "senha-secreta" }],
    ["endereço indireto do Neon", { DATABASE_URL: "postgresql://a:secreta@ep-x-pooler.y.tech/db" }],
    ["chave do mapa sem Basic", { ASTRONOMY_API_KEY: "chave-secreta" }],
    ["segredo do login curto", { BETTER_AUTH_SECRET: "chave-secreta" }],
    ["segredo do robô curto", { JOB_SECRET: "chave-secreta" }],
    ["Mailpit sem http://", { MAILPIT_URL: "localhost:8025" }],
    ["tradução sem /exec", { TRANSLATE_SCRIPT_URL: "https://script.google.com/id-secreto" }],
  ])("aponta o erro: %s", (_, changes) => {
    expect(statuses({ ...GOOD, ...changes }).filter((s) => s === "error")).toHaveLength(1);
  });

  it("nunca mostra o valor de uma chave, certa ou errada", () => {
    const wrong = {
      DATABASE_URL: "senha-secreta",
      ASTRONOMY_API_KEY: "chave-secreta",
      TRANSLATE_SCRIPT_URL: "id-secreto",
      BETTER_AUTH_SECRET: "chave-secreta",
    };
    expect(JSON.stringify([checkVariables(GOOD), checkVariables(wrong)])).not.toMatch(/secret[ao]/);
  });
});

it.each([
  ['password authentication failed for user "ana"', /senha/],
  ['database "nada" does not exist', /não existe/],
  ["connect ECONNREFUSED 127.0.0.1:5432", /Docker/],
])("explica o erro do banco: %s", (message, expected) => {
  expect(explainDbError(new Error(message))).toMatch(expected);
});
