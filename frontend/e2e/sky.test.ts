// O vigia do céu. Na previsão do robô, toda sexta é nublada
import { checkScreen, expect, test } from "./visitor.ts";

test("a dona verifica o céu, e repetir não repete os avisos", async ({ page }) => {
  await page.goto("/trilha-celeste/entrar");
  await page.getByRole("button", { name: "Dona" }).click();
  await expect(page.getByText("A receber em 30 dias")).toBeVisible();
  await page.getByRole("link", { name: "Céu e alertas" }).click();
  await expect(page.getByRole("heading", { name: "Previsão por lugar" })).toBeVisible();
  await checkScreen(page);

  // Com o limite no máximo, toda noite com reserva e nota até 9 pede atenção
  await page.getByLabel("Avisar quando a nota ficar abaixo de").fill("9");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByText(/Limite salvo/)).toBeVisible();
  const check = page.getByRole("button", { name: "Verificar agora" });
  await check.click();
  await expect(page.getByText(/alertas? novos? para a equipe/)).toBeVisible();
  await expect(page.getByText(/Para .*Marina Lopes/).first()).toBeVisible();
  await check.click();
  await expect(page.getByText(/Nenhum aviso novo/)).toBeVisible();
  await checkScreen(page);

  await page.goto("/trilha-celeste/conta/atividades");
  await expect(page.getByText("Mudou o limite do alerta de céu de 4 para 9")).toBeVisible();
});

test("a cliente pede para ser avisada se o céu de uma noite melhorar", async ({ page }) => {
  await page.goto("/trilha-celeste/entrar");
  await page.getByRole("button", { name: "Cliente" }).click();
  await expect(page.getByRole("heading", { name: /^Olá, / })).toBeVisible();

  await page.goto("/trilha-celeste/passeios/observacao");
  const cloudy = page.getByRole("radio", { name: /^sexta-feira.*nota do céu [0-3],/ }).first();
  await cloudy.check({ force: true });
  await page.getByRole("button", { name: /Avisar se melhorar/ }).click();
  await expect(page.getByText(/o aviso chega em/)).toBeVisible();
  await checkScreen(page);

  await page.goto("/trilha-celeste/conta");
  const watched = page.getByRole("region", { name: "De olho no céu" });
  await expect(watched).toContainText("Céu fechado");
  await checkScreen(page);
  await watched.getByRole("button", { name: /Não avisar mais/ }).click();
  await expect(watched).toBeHidden();
});
