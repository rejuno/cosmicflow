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
  await expect(page.getByRole("heading", { name: /^Bo[am] .+, Caio$/ })).toBeVisible();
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
  await expect(page.getByRole("heading", { name: /^Bo[am] .+, Caio$/ })).toBeVisible();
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
  await expect(page.locator(".screen__title").getByText(/às 23h45/)).toBeVisible();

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

test("a dona recebe, desfaz, reserva por alguém e baixa a planilha", async ({ page }) => {
  await page.goto("/trilha-celeste/entrar");
  await page.getByRole("button", { name: "Dona" }).click();
  const dialog = page.getByRole("dialog");
  const menu = page.getByRole("navigation", { name: "Sistema da agência" });

  // As noites de ontem que ninguém conferiu
  await page.getByRole("link", { name: /reservas para conferir/ }).click();
  await expect(page.getByText(/^\d+ reservas$/)).toBeVisible();
  await checkScreen(page);
  await page.locator(".row-button").first().click();
  await expect(dialog.getByText("Ainda não marcado")).toBeVisible();
  await checkScreen(page);
  await dialog.getByRole("button", { name: "Pix" }).click();
  await expect(dialog.getByText(/Recebido por Marina Lopes/)).toBeVisible();
  await dialog.getByRole("button", { name: "Desfazer pagamento" }).click();
  await expect(dialog.getByText("1 pagamento desfeito")).toBeVisible();
  await checkScreen(page);
  await dialog.getByRole("button", { name: "Fechar" }).click();

  await page.getByRole("button", { name: "Nova reserva" }).click();
  await expect(dialog.getByRole("button", { name: /Ana Souza/ })).toBeVisible();
  await checkScreen(page);
  await dialog.getByRole("button", { name: "Cliente novo" }).click();
  await dialog.getByLabel("Nome e sobrenome").fill("Rita Exemplo");
  await dialog.getByLabel("E-mail").fill("rita@exemplo.com");
  await dialog.getByLabel("WhatsApp").fill("62999990077");
  await dialog.getByRole("button", { name: "Reservar" }).click();
  await expect(page.getByText(/^Reserva feita para Rita Exemplo/)).toBeVisible();

  // A busca não liga para acento nem maiúscula, e fica no endereço
  await page.goto("/trilha-celeste/conta/reservas");
  await page.getByLabel("Buscar").fill("RÍTA");
  await expect(page).toHaveURL(/busca=/);
  await expect(page.getByText("1 reserva", { exact: true })).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Baixar planilha" }).click();
  expect((await download).suggestedFilename()).toMatch(/^trilha-celeste-reservas-.+\.csv$/);

  await menu.getByRole("link", { name: "Clientes" }).click();
  await expect(page.getByRole("table", { name: "Clientes" })).toBeVisible();
  await checkScreen(page);
  await page.getByRole("link", { name: "Rita Exemplo" }).click();
  await expect(page.getByRole("heading", { name: "Rita Exemplo" })).toBeVisible();
  await expect(page.getByRole("table", { name: "Reservas" })).toBeVisible();
  await checkScreen(page);

  await menu.getByRole("link", { name: "Atividades" }).click();
  await expect(page.getByText("Baixou a planilha de reservas, com 1 linha")).toBeVisible();
  await expect(page.getByText(/^Desfez o pagamento/)).toBeVisible();
});

test("no papel sai só a lista da noite", async ({ page }) => {
  await page.goto("/trilha-celeste/entrar");
  await page.getByRole("button", { name: "Dona" }).click();
  await page.locator(".next-night").getByRole("link").click();
  await expect(page.getByRole("button", { name: "Imprimir lista" })).toBeVisible();
  await expect(page.locator(".print-list")).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".print-list")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Quem vai" })).toBeHidden();
  await expect(page.locator(".system__rail")).toBeHidden();
});

test("a dona cancela uma noite, e a cliente escolhe outra", async ({ page }) => {
  await page.goto("/trilha-celeste/entrar");
  await page.getByRole("button", { name: "Cliente" }).click();
  await expect(page.getByRole("heading", { name: /^Olá, / })).toBeVisible();
  // Uma reserva da cliente, em uma noite longe: ainda dá para mudar tudo
  const { data } = await (
    await page.request.get("/v1/me/nights?tour=observacao&pageSize=50")
  ).json();
  const night = data.at(-1);
  const booked = await page.request.post("/v1/bookings", {
    data: { nightId: night.id, people: 1, idempotencyKey: crypto.randomUUID() },
    headers: { Origin: new URL(page.url()).origin },
  });
  const { id } = await booked.json();

  await page.getByRole("button", { name: "Dona", exact: true }).click();
  await expect(page.getByText("A receber em 30 dias")).toBeVisible();
  await page.goto(`/trilha-celeste/conta/noite?noite=${night.id}`);
  const dialog = page.getByRole("dialog");
  await page.getByRole("button", { name: "Cancelar noite" }).click();
  await dialog.getByLabel("Mover todos para outra noite").check();
  await expect(dialog.getByLabel("Nova noite")).toBeVisible();
  await checkScreen(page);
  await dialog.getByRole("button", { name: "Cancelar noite e avisar" }).click();
  await expect(page.getByText(/^Noite cancelada\. .+ confirmar a nova data/)).toBeVisible();
  await expect(page.getByText("Cancelada", { exact: true })).toBeVisible();
  await checkScreen(page);
  await page.goto("/trilha-celeste/conta");
  await page.getByRole("link", { name: /não respond/ }).click();
  await page.locator(".row-button").first().click();
  await expect(dialog.getByText(/pode responder até/)).toBeVisible();
  await checkScreen(page);
  await dialog.getByRole("button", { name: "Fechar" }).click();

  await page.getByRole("button", { name: "Cliente", exact: true }).click();
  await expect(page.getByRole("heading", { name: /^Olá, / })).toBeVisible();
  await page.goto(`/trilha-celeste/conta/viagem?reserva=${id}`);
  await expect(page.getByRole("button", { name: "Confirmar esta data" })).toBeVisible();
  await checkScreen(page);
  await page.getByRole("button", { name: "Mudar para esta noite" }).click();
  await expect(page.getByRole("heading", { name: "Falta a sua resposta" })).toBeHidden();
  await expect(page.getByText("Confirmada", { exact: true })).toBeVisible();
  await page.goto("/trilha-celeste/conta/mensagens");
  await expect(page.getByText(/^Nova data confirmada/).first()).toBeVisible();
});

test("a dona vê o financeiro, e o guia não", async ({ page }) => {
  await page.goto("/trilha-celeste/entrar");
  await page.getByRole("button", { name: "Dona" }).click();
  const menu = page.getByRole("navigation", { name: "Sistema da agência" });
  await menu.getByRole("link", { name: "Financeiro" }).click();
  await expect(page.getByRole("heading", { name: "Por forma de pagamento" })).toBeVisible();
  await checkScreen(page);

  // O gráfico não mente: toda coluna nasce na linha do zero, também no celular
  const chart = page.getByRole("img", { name: /^Gráfico de colunas/ });
  const gap = await chart.evaluate((element) => {
    const zero = element.querySelector("ol")!.getBoundingClientRect().top + 200;
    const bases = Array.from(element.querySelectorAll("path:first-child"));
    return Math.max(...bases.map((bar) => Math.abs(bar.getBoundingClientRect().bottom - zero)));
  });
  expect(gap).toBeLessThan(1);

  // Os 60 dias sempre têm passeios que já aconteceram e foram pagos
  await page.getByRole("combobox", { name: "Período" }).selectOption({ label: "Últimos 60 dias" });
  await expect(page.getByText(/% do recebido/).first()).toBeVisible();
  await page.getByText("Ver os valores em tabela").click();
  await expect(page.getByRole("table", { name: "Valores de cada semana" })).toBeVisible();
  await checkScreen(page);

  const sheet = page.waitForEvent("download");
  await page.getByRole("link", { name: "Baixar planilha" }).click();
  expect((await sheet).suggestedFilename()).toMatch(/^trilha-celeste-financeiro-.+\.csv$/);

  await page.getByRole("button", { name: "Guia", exact: true }).click();
  await expect(page.getByRole("heading", { name: /^Bo[am] .+, Caio$/ })).toBeVisible();
  expect((await page.request.get("/v1/agenda/finance")).status()).toBe(403);
});
