// As telas que não aparecem no caminho da reserva
import { checkScreen, expect, test } from "./visitor.ts";

const PAGES = [
  ["o início", "/trilha-celeste"],
  ["os passeios", "/trilha-celeste/passeios"],
  ["explorar o céu", "/trilha-celeste/explorar"],
  ["sobre a agência", "/trilha-celeste/sobre"],
  ["o início, em inglês", "/trilha-celeste/en"],
  ["os passeios, em inglês", "/trilha-celeste/en/tours"],
  ["um passeio, em inglês", "/trilha-celeste/en/tours/observacao"],
  ["explorar o céu, em inglês", "/trilha-celeste/en/explore"],
  ["sobre a agência, em inglês", "/trilha-celeste/en/about"],
  ["privacidade", "/trilha-celeste/privacidade"],
  ["privacidade, em inglês", "/trilha-celeste/en/privacy"],
  ["entrar", "/trilha-celeste/entrar"],
  ["esqueci a senha", "/trilha-celeste/esqueci-a-senha"],
  ["criar outra senha", `/trilha-celeste/nova-senha#codigo=${"a".repeat(32)}`],
  ["confirmar o e-mail", `/trilha-celeste/confirmar-email#codigo=${"a".repeat(32)}`],
  ["responder à remarcação, sem o código", "/trilha-celeste/remarcar"],
];

for (const [name, address] of PAGES) {
  test(`${name}: sem problemas de acessibilidade`, async ({ page }) => {
    await page.goto(address);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.waitForLoadState("networkidle");
    await checkScreen(page);
  });
}

test("responder à remarcação pelo link do e-mail", async ({ page }) => {
  // O robô não recebe e-mails, então não tem um código de verdade: a resposta aqui é fixa
  await page.route("**/v1/reschedule", (route) =>
    route.fulfill({
      json: {
        bookingId: "b1",
        tour: { slug: "observacao", name: "Observação guiada no cerrado" },
        place: { name: "Alto Paraíso" },
        people: 2,
        totalCents: 36000,
        from: { date: "2027-01-15", reason: "sky" },
        night: {
          id: "n2",
          date: "2027-01-22",
          startsAt: "2027-01-22T23:00:00.000Z",
          guide: { name: "Caio Reis" },
        },
        answerBy: "2027-01-17T12:00:00.000Z",
        nights: [
          {
            id: "n3",
            date: "2027-01-29",
            startsAt: "2027-01-29T23:00:00.000Z",
            freeSeats: 5,
            sky: { status: "too_early" },
          },
        ],
      },
    }),
  );
  await page.goto(`/trilha-celeste/remarcar#codigo=${"a".repeat(32)}`);
  await expect(page.getByRole("button", { name: "Confirmar esta data" })).toBeVisible();
  await checkScreen(page);
  await page.getByRole("button", { name: /Prefiro cancelar/ }).click();
  await checkScreen(page);
});
