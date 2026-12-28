import { beforeEach, describe, expect, it } from "vitest";
import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub, useLocation } from "react-router";
import AccountLayout from "../../layouts/AccountLayout";
import type { Finance as Data } from "../../services/types";
import { answerOverview } from "../../test/agenda";
import { renderWithProviders } from "../../test/render";
import { server } from "../../test/server";
import Finance from "./Finance";

const MARINA = {
  id: "marina",
  name: "Marina Lopes",
  email: "marina@exemplo.com",
  role: "owner",
  emailConfirmed: true,
  twoFactor: true,
  demoUntil: null,
};
const PAGE = "/trilha-celeste/conta/financeiro";
const NOTHING = { receivedCents: 0, toCheckCents: 0, forecastCents: 0 };
const FINANCE: Data = {
  period: { from: "2026-12-01", to: "2026-12-31" },
  totals: {
    receivedCents: 90000,
    toCheckCents: 36000,
    forecastCents: 54000,
    toCheck: 2,
    averageCents: 18000,
    nights: 9,
    cancelledNights: 1,
    bookings: 12,
    cancelledBookings: 3,
    missedPeople: 2,
  },
  byTour: [
    {
      slug: "observacao",
      name: "Observação guiada",
      nights: 9,
      people: 10,
      receivedCents: 90000,
      toCheckCents: 36000,
      forecastCents: 54000,
    },
    { slug: "trilha", name: "Trilha noturna", nights: 0, people: 0, ...NOTHING },
  ],
  byMethod: [
    { method: "pix", receivedCents: 60000, payments: 3 },
    { method: "card", receivedCents: 30000, payments: 1 },
    { method: "cash", receivedCents: 0, payments: 0 },
  ],
  weeks: [
    { from: "2026-12-14", to: "2026-12-20", current: false, ...NOTHING, receivedCents: 77700 },
    { from: "2026-12-21", to: "2026-12-27", current: true, ...NOTHING, toCheckCents: 36000 },
    { from: "2026-12-28", to: "2027-01-03", current: false, ...NOTHING, forecastCents: 54000 },
  ],
};

const Address = () => <output data-testid="address">{useLocation().search}</output>;

function open(address = PAGE, me: object = MARINA) {
  server.use(http.get("*/v1/me", () => HttpResponse.json({ user: me })));
  const Site = createRoutesStub([
    {
      Component: AccountLayout,
      children: [
        { path: "/trilha-celeste/conta", Component: () => <h1>Início da conta</h1> },
        {
          path: PAGE,
          Component: () => (
            <>
              <Finance />
              <Address />
            </>
          ),
        },
      ],
    },
  ]);
  renderWithProviders(<Site initialEntries={[address]} />);
  return userEvent.setup();
}

let asked: string[] = [];
const answer = (data: Data) =>
  http.get("*/v1/agenda/finance", ({ request }) => {
    asked.push(new URL(request.url).search);
    return HttpResponse.json(data);
  });
beforeEach(() => {
  asked = [];
  server.use(answerOverview(), answer(FINANCE));
});
const section = async (name: string) => within(await screen.findByRole("region", { name }));

describe("financeiro", () => {
  it("mostra os números, os passeios e as formas de pagamento", async () => {
    open();
    const link = await screen.findByRole("link", { name: "2 reservas sem registro" });
    expect(link).toHaveAttribute("href", expect.stringContaining("situacao=conferir"));
    expect(screen.getByText("De 01/12 a 31/12")).toBeInTheDocument();
    expect((await section("Por passeio")).getByText(/9 noites, 10 pessoas/)).toBeInTheDocument();
    const methods = await section("Por forma de pagamento");
    expect(methods.getByText("67% do recebido, em 3 pagamentos")).toBeInTheDocument();
    expect((await section("Noites do período")).getByText("3 de 12")).toBeInTheDocument();
  });

  it("o gráfico tem uma descrição, e a tabela tem todas as semanas", async () => {
    const user = open();
    const chart = await section("Semana a semana");
    expect(chart.getByRole("img")).toHaveAccessibleName(
      /3 semanas\. A maior é a de 14\/12 a 20\/12, com R\$\s777/,
    );
    await user.click(chart.getByText("Ver os valores em tabela"));
    const rows = within(chart.getByRole("table")).getAllByRole("row");
    expect(rows).toHaveLength(4);
    expect(rows[1]).toHaveTextContent(/14\/12 a 20\/12R\$\s777R\$\s0R\$\s0/);
  });

  it("começa na semana de hoje, e mostra os valores da coluna apontada", async () => {
    open();
    const chart = await section("Semana a semana");
    expect(chart.getByText("Esta semana")).toBeInTheDocument();
    fireEvent.pointerEnter(chart.getByText("14/12"));
    fireEvent.pointerOver(chart.getByText("14/12"));
    expect(chart.queryByText("Esta semana")).not.toBeInTheDocument();
    expect(chart.getAllByText(/^R\$\s777$/)).toHaveLength(2); // na legenda e na tabela
  });

  it("o período vai para o endereço, para o pedido e para a planilha", async () => {
    const user = open();
    await user.selectOptions(await screen.findByLabelText("Período"), "Mês passado");
    expect(screen.getByTestId("address")).toHaveTextContent("?periodo=mes-passado");
    expect(asked.at(-1)).toBe("?period=last_month");
    expect(screen.getByRole("link", { name: "Baixar planilha" })).toHaveAttribute(
      "href",
      "/v1/agenda/finance/sheet?period=last_month",
    );
  });

  it("sem nada no período, explica em vez de desenhar vazio", async () => {
    const totals = { ...FINANCE.totals, ...NOTHING, toCheck: 0, averageCents: null };
    const weeks = FINANCE.weeks.map((week) => ({ ...week, ...NOTHING }));
    server.use(answer({ ...FINANCE, totals, weeks }));
    open(`${PAGE}?periodo=proximos-30-dias`);
    expect(await screen.findByText("Nenhuma reserva sem registro")).toBeInTheDocument();
    expect(screen.getByText("Sem dados")).toBeInTheDocument();
    expect(screen.getByText(/Nenhum pagamento registrado/)).toBeInTheDocument();
    expect(asked).toEqual(["?period=next_30_days"]);
  });

  it("o guia volta para o início, sem pedir nada ao servidor", async () => {
    server.use(http.get("*/v1/guide", () => HttpResponse.json({})));
    open(PAGE, { ...MARINA, role: "guide" });
    expect(await screen.findByRole("heading", { name: "Início da conta" })).toBeInTheDocument();
    expect(asked).toEqual([]);
  });
});
