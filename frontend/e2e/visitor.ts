/// <reference lib="dom" />
/*
 * O VISITANTE do robô. Toda página aberta por ele falha o teste se der erro no console, o que
 * inclui um bloqueio da CSP.
 */
import AxeBuilder from "@axe-core/playwright";
import { test as base, expect, type Page } from "@playwright/test";

export const test = base.extend({
  page: async ({ page, baseURL }, runTest) => {
    const errors: string[] = [];
    page.on("console", (message) => {
      // Ninguém entrou: o servidor responde 401 a "quem sou eu?", e o Chrome sempre anota
      const signedOut = message.text().includes("401") && message.location().url.endsWith("/v1/me");
      // O teste que corta o sinal: o Chrome anota cada pedido que não saiu
      const offline = message.text().includes("ERR_INTERNET_DISCONNECTED");
      if (message.type() === "error" && !signedOut && !offline) errors.push(message.text());
    });
    page.on("pageerror", (error) => errors.push(error.message));
    // Nada de internet: as fontes do Google viram um arquivo vazio
    await page.route(
      (url) => url.origin !== baseURL,
      (route) => route.fulfill({ contentType: "text/css", body: "" }),
    );
    // Cada teste é um visitante de outro endereço: juntos, passariam do limite de pedidos
    const visitor = `203.0.113.${1 + Math.floor(Math.random() * 254)}`;
    await page.route(/\/(v1|api)\//, (route) =>
      route.continue({ headers: { ...route.request().headers(), "x-forwarded-for": visitor } }),
    );
    await runTest(page);
    expect(errors, "erros no console").toEqual([]);
  },
});

export { expect };

// Os níveis A e AA das regras de acessibilidade para a web (WCAG 2.2)
const RULES = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// soft: mostra todos os problemas de uma vez, em vez de parar no primeiro
export async function checkScreen(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .options({ preload: false }) // sem baixar de novo os estilos: a CSP não deixa
    .withTags(RULES)
    .analyze();
  const problems = violations.flatMap(({ id, help, nodes }) =>
    nodes.map(({ target, failureSummary }) => ({ id, help, target, failureSummary })),
  );
  expect.soft(problems, `acessibilidade de ${page.url()}`).toEqual([]);

  const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect.soft(extra, `sobra na lateral de ${page.url()}`).toBeLessThanOrEqual(0);
}
