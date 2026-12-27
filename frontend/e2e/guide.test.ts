// O guia em campo, pela demonstração: a chegada de um grupo inteiro, com o sinal caindo no meio
import type { Page } from "@playwright/test";
import { checkScreen, expect, test } from "./visitor.ts";

type Night = { id: string; date: string; startsAt: string; takenSeats: number };

async function enterAsGuide(page: Page) {
  await page.goto("/trilha-celeste/entrar");
  await page.getByRole("button", { name: "Guia", exact: true }).click();
  await expect(page.getByRole("heading", { name: /^Bo[am] .+, Caio$/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Precisa de você" })).toBeVisible();
  const { nights, toReport } = (await (await page.request.get("/v1/guide")).json()) as {
    nights: Night[];
    toReport: Night[];
  };
  // en-CA escreve a data como o banco: 2026-12-27
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  const tonight = [...nights, ...toReport].find(({ date }) => date === today)!;
  return { tonight, later: nights.filter(({ date }) => date > today) };
}

const openNight = (page: Page, { id }: { id: string }, part = "grupo") =>
  page.goto(`/trilha-celeste/conta/noite?noite=${id}&parte=${part}`);

test("a chegada de um grupo inteiro no escuro, sem sinal no meio", async ({ page, context }) => {
  const { tonight } = await enterAsGuide(page);
  await checkScreen(page);
  await openNight(page, tonight);
  await page.getByRole("button", { name: "Luz vermelha" }).click();
  await expect(page.getByRole("button", { name: "Luz vermelha" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await checkScreen(page);

  const buttons = page.getByRole("button", { name: "Chegou", exact: true });
  await expect(buttons.first()).toBeVisible();
  const total = await buttons.count();
  for (let i = 0; i < total; i += 1) {
    // Botão para o polegar, no escuro: o mínimo da regra de acessibilidade é 24
    expect((await buttons.nth(i).boundingBox())!.height).toBeGreaterThanOrEqual(56);
  }

  await context.setOffline(true);
  for (let i = 0; i < total; i += 1) await buttons.nth(i).click();
  await expect(page.getByText(/guardadas? neste celular/)).toBeVisible();
  await expect(page.getByRole("heading", { name: /^(\d+) de \1 cheg/ })).toBeVisible();
  await checkScreen(page);

  await context.setOffline(false);
  await expect(page.getByText(/guardadas? neste celular/)).toBeHidden();
  // Recarregar traz o que está no servidor, não o que estava no celular
  await page.reload();
  await expect(page.getByRole("heading", { name: /^(\d+) de \1 cheg/ })).toBeVisible();
  await expect(page.getByText("Chegou, falta pagar")).toHaveCount(total);

  await page
    .getByRole("button", { name: /^Receber/ })
    .first()
    .click();
  await checkScreen(page);
  await page.getByRole("dialog").getByRole("button", { name: "Pix" }).click();
  await expect(page.getByText(/^Chegou, pago em Pix/)).toBeVisible();
});

test("o guia pede a troca, e a dona responde", async ({ page, isMobile }) => {
  const { later } = await enterAsGuide(page);
  const night = later[0]!;
  await openNight(page, night);
  await page.getByRole("button", { name: "Pedir troca de guia" }).click();
  await page.getByLabel("Motivo").fill("Consulta médica no mesmo dia");
  await checkScreen(page);
  await page.getByRole("button", { name: "Enviar pedido" }).click();
  await expect(page.getByText("Você pediu a troca desta noite.")).toBeVisible();
  await checkScreen(page);

  // No celular, os papéis da demonstração ficam na tela de entrada
  if (isMobile) return;
  await page.getByRole("button", { name: "Dona", exact: true }).click();
  // A mesma página, agora com os olhos da dona
  await expect(page.getByRole("heading", { name: "Caio pediu troca" })).toBeVisible();
  await checkScreen(page);
  await page.getByRole("button", { name: "Manter Caio" }).click();
  await expect(page.getByRole("heading", { name: "Caio pediu troca" })).toBeHidden();
});

test("material, roteiro, recado, relatório e folga", async ({ page }) => {
  const { later } = await enterAsGuide(page);
  await openNight(page, later[0]!, "preparo");
  const item = page.getByRole("checkbox").last();
  await item.click();
  await expect(item).toBeChecked();
  await checkScreen(page);

  await page.getByRole("button", { name: "Roteiro" }).click();
  await expect(page.getByRole("heading", { name: "Roteiro da noite" })).toBeVisible();
  await checkScreen(page);

  const withGroup = later.find(({ takenSeats }) => takenSeats > 0)!;
  await openNight(page, withGroup);
  await page.getByRole("button", { name: "Recado ao grupo" }).click();
  // Na demonstração, o link nunca leva o telefone inventado
  await expect(
    page
      .getByRole("dialog")
      .getByRole("link", { name: /WhatsApp/ })
      .first(),
  ).toHaveAttribute("href", /^https:\/\/wa\.me\/\?text=Oi/);
  await checkScreen(page);
  await page.getByRole("button", { name: "Fechar" }).click();

  await page.goto("/trilha-celeste/conta/noites-feitas");
  await expect(page.getByText("Noites guiadas")).toBeVisible();
  await checkScreen(page);
  await page
    .getByRole("link", { name: /o relatório de/ })
    .first()
    .click();
  await page.getByRole("radio", { name: "Algumas nuvens" }).check();
  await page.getByLabel("O que deu para ver").fill("Saturno, a Lua e Órion inteira.");
  await checkScreen(page);
  await page.getByRole("button", { name: /Enviar relatório|Salvar correção/ }).click();
  await expect(page.getByText(/Relatório salvo/)).toBeVisible();

  await page.goto("/trilha-celeste/conta/folgas");
  // As noites de exemplo vão até 30 dias: depois disso, o dia está livre
  const free = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  await page.getByLabel("Dia", { exact: true }).fill(free);
  await page.getByRole("button", { name: "Marcar folga" }).click();
  await expect(page.getByRole("button", { name: /^Tirar a folga/ })).toBeVisible();
  await checkScreen(page);
});
