import { describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import AccountLayout from "../../layouts/AccountLayout";
import { addDays, formatDatePart, todayInBrasilia } from "../../lib/format";
import { addMonths, monthOf } from "../../lib/month";
import type { AgendaNight } from "../../services/types";
import { agendaNight, answerOverview, EMPTY_OVERVIEW } from "../../test/agenda";
import { renderWithProviders } from "../../test/render";
import { server } from "../../test/server";
import Account from "../Account";
import Agenda from "./Agenda";

const MARINA = {
  id: "marina",
  name: "Marina Lopes",
  email: "marina@exemplo.com",
  role: "owner",
  emailConfirmed: true,
  twoFactor: true,
  demoUntil: null,
};
const TODAY = todayInBrasilia();
const MONTH = monthOf(TODAY);
const HOME = "/trilha-celeste/conta";
const AGENDA = `${HOME}/agenda`;

function open(address: string, me: object = MARINA) {
  server.use(
    http.get("*/v1/me", () => HttpResponse.json({ user: me })),
    http.get("*/v1/team", () =>
      HttpResponse.json({
        data: [
          { id: "bia", name: "Bia Santos", role: "guide" },
          { id: "caio", name: "Caio Reis", role: "guide" },
        ],
      }),
    ),
  );
  const Site = createRoutesStub([
    {
      Component: AccountLayout,
      children: [
        { path: HOME, Component: Account },
        { path: AGENDA, Component: Agenda },
      ],
    },
  ]);
  renderWithProviders(<Site initialEntries={[address]} />);
  return userEvent.setup();
}

// O servidor de mentira guarda quais meses foram pedidos
function answerAgenda(nightsOf: (month: string) => AgendaNight[]) {
  const asked: string[] = [];
  server.use(
    http.get("*/v1/agenda", ({ request }) => {
      const month = new URL(request.url).searchParams.get("month")!;
      asked.push(month);
      return HttpResponse.json({ data: nightsOf(month) });
    }),
  );
  return asked;
}

describe("Visão geral", () => {
  it("mostra os números, a próxima saída e o que pede uma decisão", async () => {
    const night = agendaNight("n1", addDays(TODAY, 1), {
      sky: { status: "available", score: 1.4, level: "poor" },
    });
    server.use(
      answerOverview({
        numbers: {
          nights: 12,
          seats: 80,
          takenSeats: 20,
          toReceiveCents: 360000,
          weekNights: 1,
          weekPeople: 4,
        },
        next: night,
        week: [night],
        decisions: [{ kind: "closed_sky", night }],
      }),
    );
    open(HOME);

    expect(await screen.findByText("25%")).toBeInTheDocument();
    expect(document.body).toHaveTextContent(/A receber em 30 dias\s*R\$\s*3\.600/);
    expect(document.body).toHaveTextContent("20 de 80 vagas, em 12 noites");
    expect(screen.getByRole("region", { name: night.tour.name })).toHaveTextContent("É amanhã");
    const task = screen.getByRole("link", { name: /Céu fechado em .*4 pessoas/ });
    expect(task).toHaveAttribute(
      "href",
      `${AGENDA}?mes=${night.date.slice(0, 7)}&passeio=observacao&modo=lista`,
    );
    // O menu avisa em qualquer tela
    const menu = screen.getByRole("navigation", { name: "Sistema da agência" });
    expect(within(menu).getByRole("link", { name: /Visão geral 1 esperando/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("sem reservas, explica o que vai aparecer", async () => {
    server.use(answerOverview(EMPTY_OVERVIEW));
    open(HOME);
    expect(await screen.findByText(/Tudo em dia/)).toBeInTheDocument();
    expect(screen.getByText("0%")).toBeInTheDocument();
    expect(screen.getByText(/Quando alguém reservar/)).toBeInTheDocument();
  });

  it("se o servidor falhar, mostra o código do erro e deixa tentar de novo", async () => {
    server.use(
      http.get("*/v1/agenda/overview", () =>
        HttpResponse.json({ error: "x" }, { status: 500, headers: { "X-Request-Id": "abc123" } }),
      ),
    );
    const user = open(HOME);
    expect(await screen.findByRole("alert")).toHaveTextContent("abc123");
    server.use(answerOverview());
    await user.click(screen.getByRole("button", { name: "Tentar de novo" }));
    expect(await screen.findByText(/Tudo em dia/)).toBeInTheDocument();
  });
});

describe("Agenda", () => {
  const day = `${MONTH}-15`;
  const own = agendaNight("n1", day);
  const cancelled = agendaNight("n2", day, {
    status: "cancelled",
    sky: null,
    tour: { slug: "astrofoto", name: "Astrofotografia da Via Láctea" },
    guide: { id: "bia", name: "Bia Santos" },
  });

  it("mostra cada noite no dia certo, e as canceladas também", async () => {
    server.use(answerOverview());
    answerAgenda(() => [own, cancelled]);
    open(AGENDA);

    const grid = await screen.findByRole("region", { name: "Calendário do mês" });
    const label = formatDatePart(day, { day: "numeric", month: "long" });
    const cell = within(grid).getByLabelText(label).closest("li")!;
    expect(cell).toHaveTextContent("com Caio Reis, 4 de 10 vagas, Céu bom, nota 8,2");
    expect(cell).toHaveTextContent("com Bia Santos, cancelada");
    expect(within(grid).getAllByRole("listitem", { current: "date" })).toHaveLength(1);
  });

  it("filtra por guia na lista e troca de mês pelas setas", async () => {
    server.use(answerOverview());
    const asked = answerAgenda((month) => (month === MONTH ? [own, cancelled] : []));
    const user = open(`${AGENDA}?modo=lista`);

    const table = await screen.findByRole("table", { name: "Noites do mês" });
    expect(within(table).getAllByRole("row")).toHaveLength(3); // o cabeçalho e as duas
    await user.selectOptions(await screen.findByLabelText("Guia"), "Bia Santos");
    expect(within(table).getAllByRole("row")).toHaveLength(2);
    expect(table).toHaveTextContent("Cancelada");

    await user.click(screen.getByRole("button", { name: "Próximo mês" }));
    expect(await screen.findByText("Nenhuma noite neste mês")).toBeInTheDocument();
    expect(screen.getByLabelText("Guia")).toHaveDisplayValue("Bia Santos");
    expect(new Set(asked)).toEqual(new Set([MONTH, addMonths(MONTH, 1)]));
  });

  it("um endereço escrito errado abre o mês de hoje, com todas as noites", async () => {
    server.use(answerOverview());
    const asked = answerAgenda(() => [own]);
    open(`${AGENDA}?mes=2099-99&passeio=nada&guia=ninguem&modo=lista`);
    expect(await screen.findByRole("table")).toHaveTextContent("Caio Reis");
    expect(new Set(asked)).toEqual(new Set([MONTH]));
  });

  it.each([
    ["o guia", { ...MARINA, role: "guide" }],
    ["a dona sem o código do celular", { ...MARINA, twoFactor: false }],
  ])("%s volta para o início, e nada da agenda é pedido", async (_name, me) => {
    const asked = answerAgenda(() => [own]);
    open(AGENDA, me);
    expect(await screen.findByRole("heading", { name: "Olá, Marina" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Agenda" })).not.toBeInTheDocument();
    await waitFor(() => expect(asked).toEqual([]));
  });
});
