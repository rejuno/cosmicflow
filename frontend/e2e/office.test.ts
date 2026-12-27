// O sistema da agência, pela demonstração: a dona vê a agenda inteira, e o guia não
import { checkScreen, expect, test } from "./visitor.ts";

test("a dona vê a visão geral e a agenda. O guia recebe 403", async ({ page, isMobile }) => {
  await page.goto("/trilha-celeste/entrar");
  await page.getByRole("button", { name: "Dona" }).click();
  await expect(page.getByRole("heading", { name: /^Bo[am] .+, Marina$/ })).toBeVisible();
  await expect(page.getByText("A receber em 30 dias")).toBeVisible();
  await checkScreen(page);

  await page.getByRole("link", { name: "Agenda", exact: true }).click();
  // O celular só tem a lista
  const nights = isMobile
    ? page.getByRole("table", { name: "Noites do mês" })
    : page.getByRole("region", { name: "Calendário do mês" });
  await expect(page.getByRole("button", { name: "Próximo mês" })).toBeEnabled();
  // As noites de exemplo vão de hoje até 30 dias: o mês do meio desse período sempre tem alguma
  const middle = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().slice(0, 7);
  await page.goto(`/trilha-celeste/conta/agenda?mes=${middle}`);
  await expect(nights.getByText(/Caio Reis/).first()).toBeAttached();
  await checkScreen(page);
  await page.goto(`/trilha-celeste/conta/agenda?modo=lista&mes=${middle}`);
  await expect(page.getByRole("table", { name: "Noites do mês" })).toBeVisible();
  await checkScreen(page);

  // Trocar de papel no mesmo endereço: a tela some, e o servidor também recusa
  await page.getByRole("button", { name: "Guia", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Olá, Caio" })).toBeVisible();
  const answer = await page.request.get("/v1/agenda?month=2026-12");
  expect(answer.status()).toBe(403);
});

test("a dona repete uma noite, e a data ocupada é pulada", async ({ page, isMobile }) => {
  // Depois das noites de exemplo, que vão até 30 dias
  const day = (n: number) =>
    new Date(Date.now() + (40 + n) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await page.goto("/trilha-celeste/entrar");
  await page.getByRole("button", { name: "Dona" }).click();
  const start = page.getByRole("button", { name: "Abrir nova noite" });
  const dialog = page.getByRole("dialog");

  await start.click();
  await dialog.getByLabel("Data").fill(day(7));
  await checkScreen(page);
  await dialog.getByRole("button", { name: "Abrir noite" }).click();
  await expect(dialog.getByRole("heading", { name: "1 noite aberta" })).toBeVisible();
  await dialog.getByRole("button", { name: "Fechar" }).click();
  await expect(start).toBeFocused();

  await start.click();
  await dialog.getByLabel("Data").fill(day(0));
  await dialog.getByLabel("Repetir").selectOption("4");
  await dialog.getByRole("button", { name: "Abrir noites" }).click();
  await expect(dialog.getByRole("heading", { name: "3 noites abertas" })).toBeVisible();
  await expect(dialog.getByText("1 data pulada")).toBeVisible();
  await checkScreen(page);

  await dialog.getByRole("link", { name: "Ver na agenda" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("table", { name: "Noites do mês" })).toBeVisible();

  // O guia não abre noites, nem falando direto com o servidor
  if (isMobile) return;
  await page.getByRole("button", { name: "Guia", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Olá, Caio" })).toBeVisible();
  const answer = await page.request.post("/v1/agenda/nights", {
    data: {},
    headers: { Origin: new URL(page.url()).origin },
  });
  expect(answer.status()).toBe(403);
  expect(await answer.text()).not.toContain("details");
});

test("a dona muda uma noite e o preço de um passeio", async ({ page }) => {
  await page.goto("/trilha-celeste/entrar");
  await page.getByRole("button", { name: "Dona" }).click();
  const dialog = page.getByRole("dialog");

  // A próxima saída sempre tem alguém reservado
  await page.locator(".next-night").getByRole("link").click();
  await expect(page.getByRole("heading", { name: "Quem vai" })).toBeVisible();
  await expect(page.getByRole("link", { name: "← Agenda" })).toBeVisible();
  await checkScreen(page);
  await page.getByRole("button", { name: "Editar noite" }).click();
  await dialog.getByLabel("Horário").fill("23:45");
  await expect(dialog.getByText(/novo horário por e-mail/)).toBeVisible();
  await checkScreen(page);
  await dialog.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText(/Noite atualizada\. \d+ clientes? va?i?/)).toBeVisible();
  await expect(page.getByText(/às 23h45/)).toBeVisible();

  await page.getByRole("link", { name: "Passeios", exact: true }).click();
  await page.getByRole("button", { name: /^Editar Observação/ }).click();
  await dialog.getByLabel("Preço por pessoa (R$)").fill("250");
  await checkScreen(page);
  await dialog.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText(/mudança salva/)).toBeVisible();
  await expect(page.getByText(/^R\$\s*250$/)).toBeVisible();
  await checkScreen(page);

  // O site da cópia já cobra o preço novo
  await page.goto("/trilha-celeste/passeios/observacao");
  await expect(page.getByText(/R\$\s*250/).first()).toBeVisible();
});

test("a dona convida um guia, retira o acesso, e o registro conta tudo", async ({ page }) => {
  await page.goto("/trilha-celeste/entrar");
  await page.getByRole("button", { name: "Dona" }).click();
  const dialog = page.getByRole("dialog");
  const menu = page.getByRole("navigation", { name: "Sistema da agência" });

  await menu.getByRole("link", { name: "Equipe" }).click();
  await expect(page.getByRole("heading", { name: "O que cada um pode fazer" })).toBeVisible();
  await checkScreen(page);
  await page.getByRole("button", { name: "Convidar guia" }).click();
  await dialog.getByLabel("Nome e sobrenome").fill("Lia Exemplo");
  await dialog.getByLabel("E-mail").fill("lia@exemplo.com");
  await dialog.getByLabel("WhatsApp").fill("62999990050");
  await checkScreen(page);
  await dialog.getByRole("button", { name: "Convidar" }).click();
  await expect(page.getByText("Guia, convite enviado")).toBeVisible();

  // Quem tem noites marcadas não sai antes de outra pessoa assumir
  await page.getByRole("button", { name: "Retirar acesso de Caio Reis" }).click();
  await expect(dialog.getByText(/ainda guia \d+ noites/)).toBeVisible();
  await dialog.getByRole("button", { name: "Voltar" }).click();
  await page.getByRole("button", { name: "Retirar acesso de Lia Exemplo" }).click();
  await dialog.getByRole("button", { name: "Retirar acesso" }).click();
  await expect(page.getByText("Guia, sem acesso")).toBeVisible();

  await menu.getByRole("link", { name: "Atividades" }).click();
  await expect(page.getByText("Retirou o acesso de Lia Exemplo")).toBeVisible();
  await expect(page.getByText("Convidou Lia Exemplo para a equipe")).toBeVisible();
  await checkScreen(page);
});
