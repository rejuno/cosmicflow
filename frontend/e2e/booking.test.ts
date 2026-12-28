// O caminho que dá dinheiro: escolher a noite → criar conta → reservar → ver a viagem → cancelar
import { readFile } from "node:fs/promises";
import { checkScreen, expect, test } from "./visitor.ts";

test("uma pessoa nova reserva uma noite, vê a viagem e cancela", async ({ page }, info) => {
  test.slow(); // confere a acessibilidade em mais de 15 momentos
  const parts = page.getByRole("group", { name: "Partes da viagem" });
  const check = () => checkScreen(page);

  await test.step("escolhe o passeio, o grupo e a noite", async () => {
    await page.goto("/trilha-celeste/passeios/observacao");
    const box = page.getByRole("complementary", { name: "Reservar" });
    // A última noite da lista: longe o bastante para cancelar sem custo
    const night = box.getByRole("radio", { disabled: false }).last();
    await expect(night).toBeVisible();
    // O grupo começa em 2
    await box.getByRole("button", { name: "Mais uma pessoa" }).click();
    await night.check({ force: true });
    await check();
    await box.getByRole("link", { name: "Reservar esta noite" }).click();
    await expect(page.getByRole("heading", { name: "Entre para reservar" })).toBeVisible();
    await check();
  });

  await test.step("cria a conta e volta para a mesma escolha", async () => {
    await page.getByRole("link", { name: "Criar conta" }).click();
    await page.getByLabel("Nome completo").fill("Lia Teste");
    await page.getByLabel("Data de nascimento").fill("1990-05-10");
    await page.getByLabel("WhatsApp").first().fill("61999990000");
    await check();
    await page.getByRole("button", { name: "Continuar" }).click();

    const email = `robo-${info.project.name}-${Date.now()}@exemplo.com`;
    await page.getByLabel("E-mail").first().fill(email);
    await page.getByLabel("Crie uma senha").fill("estrela123");
    await page.getByLabel("Repita a senha").fill("estrela123");
    await check();
    await page.getByRole("button", { name: "Continuar" }).click();

    await page.getByLabel(/Li e aceito/).check();
    await check();
    await page.getByRole("button", { name: "Criar minha conta" }).click();
    await expect(page.getByRole("heading", { name: "Tudo certo, Lia?" })).toBeVisible();
    await expect(page.getByText(/^3 pessoas/).first()).toBeVisible();
    await check();
  });

  const code = await test.step("reserva e recebe o código", async () => {
    await page.getByRole("button", { name: "Confirmar reserva" }).click();
    await expect(page.getByRole("heading", { name: "Sua noite está reservada" })).toBeVisible();
    await check();
    return page.locator(".trip-code b").innerText();
  });

  await test.step("encontra a viagem na área do cliente", async () => {
    await page.goto("/trilha-celeste/conta");
    await expect(page.getByRole("heading", { name: "Olá, Lia" })).toBeVisible();
    await check();
    await page.goto("/trilha-celeste/conta/mensagens");
    await expect(page.getByText(/reserva/i).first()).toBeVisible();
    await check();
    await page.goto("/trilha-celeste/conta/viagens");
    await page
      .getByRole("link", { name: /Observação guiada/ })
      .first()
      .click();
    await expect(page.getByText(`Reserva ${code}`)).toBeVisible();
    for (const part of ["Roteiro", "Preparar", "Reserva"]) {
      await parts.getByRole("button", { name: part }).click();
      await check();
    }
  });

  await test.step("cancela, e continua cancelada ao recarregar", async () => {
    await page.getByRole("button", { name: "Cancelar reserva" }).click();
    await check();
    await page.getByRole("button", { name: "Sim, cancelar" }).click();
    await expect(page.getByRole("heading", { name: "Viagem cancelada" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { name: "Viagem cancelada" })).toBeVisible();
    await check();
  });

  await test.step("corrige e baixa os próprios dados", async () => {
    await page.goto("/trilha-celeste/conta/dados");
    await page.getByLabel(/Cidade e estado/).fill("Goiânia, GO");
    await page.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByText("Pronto, seus dados foram salvos.")).toBeVisible();
    await check();
    const waiting = page.waitForEvent("download");
    await page.getByRole("link", { name: "Baixar meus dados" }).click();
    const file = JSON.parse(await readFile(await (await waiting).path(), "utf8"));
    expect(file.conta).toMatchObject({ nome: "Lia Teste", cidade: "Goiânia, GO" });
    expect(file.reservas).toHaveLength(1);
  });

  await test.step("apaga a conta, e ninguém mais entra nela", async () => {
    await page.getByRole("button", { name: "Apagar minha conta" }).click();
    await page.getByLabel("Sua senha, para confirmar").fill("estrela123");
    await check();
    await page.getByRole("button", { name: "Apagar para sempre" }).click();
    await expect(page.getByRole("heading", { name: "Sua conta foi apagada" })).toBeVisible();
    await check();
    await page.goto("/trilha-celeste/conta");
    await expect(page.getByRole("heading", { name: "Entre na sua conta" })).toBeVisible();
  });
});

test("na demonstração, reserva sem cadastro e vê a previsão da noite", async ({ page }) => {
  await page.goto("/trilha-celeste/passeios/observacao");
  // A nota só existe para os próximos dias
  await page
    .getByRole("radio", { name: /nota do céu/ })
    .last()
    .check({ force: true });
  await page.getByRole("link", { name: "Reservar esta noite" }).click();
  await page.getByRole("button", { name: "Testar como cliente" }).click();
  await page.getByRole("button", { name: "Confirmar reserva" }).click();
  await page.getByRole("link", { name: "Ver a viagem" }).click();
  await page.getByRole("button", { name: "Céu", exact: true }).click();
  await checkScreen(page);
  await page.goto("/trilha-celeste/conta");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Olá");
  await checkScreen(page);
  await page.goto("/trilha-celeste/conta/dados");
  await expect(page.getByRole("heading", { name: "Meus dados", exact: true })).toBeVisible();
  await checkScreen(page);
});
