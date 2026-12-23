// Roda as provas das regras no terminal, sem instalar nada: npm test
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

// As regras são scripts de navegador. Aqui elas ganham um "window" mínimo, sem tela.
const window = {};
const contexto = vm.createContext({ window, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } });
for (const nome of ["ceu", "regras", "regras-gestao", "dados", "provas"]) {
  const arquivo = new URL(`../site/js/${nome}.js`, import.meta.url);
  vm.runInContext(fs.readFileSync(arquivo, "utf8"), contexto, { filename: nome + ".js" });
}

for (const p of window.Provas.lista) test(`regra ${p.regra}: ${p.nome}`, () => assert.equal(p.roda(), true));

test("as 17 regras têm pelo menos uma prova", () => {
  assert.equal(new Set(window.Provas.lista.map((p) => p.regra)).size, 17);
});
