// As telas que não aparecem no caminho da reserva
import { checkScreen, expect, test } from "./visitor.ts";

const PAGES = [
  ["o início", "/trilha-celeste"],
  ["os passeios", "/trilha-celeste/passeios"],
  ["entrar", "/trilha-celeste/entrar"],
  ["esqueci a senha", "/trilha-celeste/esqueci-a-senha"],
  ["criar outra senha", `/trilha-celeste/nova-senha#codigo=${"a".repeat(32)}`],
  ["confirmar o e-mail", `/trilha-celeste/confirmar-email#codigo=${"a".repeat(32)}`],
];

for (const [name, address] of PAGES) {
  test(`${name}: sem problemas de acessibilidade`, async ({ page }) => {
    await page.goto(address);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await checkScreen(page);
  });
}
