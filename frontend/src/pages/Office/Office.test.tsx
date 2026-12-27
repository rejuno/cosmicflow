import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import AccountLayout from "../../layouts/AccountLayout";
import { addDays, formatDatePart, formatShortDate, todayInBrasilia } from "../../lib/format";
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
        waiting: 0,
        toCheck: 2,
        skyLate: false,
        swaps: [],
        issues: [],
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
    const task = screen.getByRole("link", { name: /Céu ruim em .*4 pessoas/ });
    expect(task).toHaveAttribute("href", `${HOME}/noite?noite=n1`);
    // O menu avisa em qualquer tela
    const menu = screen.getByRole("navigation", { name: "Sistema da agência" });
    expect(within(menu).getByRole("link", { name: /Visão geral 2 esperando/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("avisa quando o robô do céu não aparece", async () => {
    server.use(answerOverview({ ...EMPTY_OVERVIEW, skyLate: true }));
    open(HOME);
    expect(await screen.findByRole("link", { name: /robô do céu está atrasado/ })).toHaveAttribute(
      "href",
      `${HOME}/ceu`,
    );
    expect(screen.queryByText(/Tudo em dia/)).not.toBeInTheDocument();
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
    ["o guia", { ...MARINA, role: "guide" }, /^Bo[am] .+, Marina$/],
    ["a dona sem o código do celular", { ...MARINA, twoFactor: false }, "Olá, Marina"],
  ])("%s volta para o início, e nada da agenda é pedido", async (_name, me, title) => {
    server.use(http.get("*/v1/guide", () => HttpResponse.json({ nights: [], toReport: [] })));
    const asked = answerAgenda(() => [own]);
    open(AGENDA, me);
    expect(await screen.findByRole("heading", { name: title })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Agenda" })).not.toBeInTheDocument();
    await waitFor(() => expect(asked).toEqual([]));
  });
});

describe("Abrir nova noite", () => {
  const DATE = addDays(TODAY, 40);
  const week = (n: number) => addDays(DATE, n * 7);
  const dialog = () => screen.getByRole("dialog");
  let sent: unknown[];

  beforeEach(() => {
    // O jsdom não tem janela modal
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    sent = [];
    server.use(
      answerOverview(),
      http.get("*/v1/agenda/options", () =>
        HttpResponse.json({
          tours: [
            {
              slug: "observacao",
              name: "Observação guiada",
              defaultSeats: 10,
              time: "20:30",
              guideId: "caio",
            },
            {
              slug: "familia",
              name: "Noite em família",
              defaultSeats: 12,
              time: null,
              guideId: null,
            },
          ],
          guides: [
            { id: "bia", name: "Bia Santos" },
            { id: "caio", name: "Caio Reis" },
          ],
        }),
      ),
    );
  });

  const answerOpening = (body: object, status = 201) =>
    server.use(
      http.post("*/v1/agenda/nights", async ({ request }) => {
        sent.push(await request.json());
        return HttpResponse.json(body, { status });
      }),
    );

  async function fill(user: ReturnType<typeof open>) {
    await user.click(await screen.findByRole("button", { name: "Abrir nova noite" }));
    const date = await within(dialog()).findByLabelText("Data");
    await user.type(date, DATE);
  }

  it("repete por 4 semanas e diz qual data foi pulada, e por quê", async () => {
    answerOpening({
      created: [week(0), week(1), week(3)],
      skipped: [{ date: week(2), reason: "guide_busy" }],
    });
    const user = open(HOME);
    await fill(user);
    await user.selectOptions(within(dialog()).getByLabelText("Repetir"), "4");
    expect(dialog()).toHaveTextContent(`A última será em ${formatShortDate(week(3))}`);
    await user.click(within(dialog()).getByRole("button", { name: "Abrir noites" }));

    const title = await screen.findByRole("heading", { name: "3 noites abertas" });
    expect(title).toHaveFocus();
    expect(dialog()).toHaveTextContent("1 data pulada");
    expect(dialog()).toHaveTextContent(`${formatShortDate(week(2))}: Caio Reis já tem um passeio`);
    expect(sent).toEqual([
      { tour: "observacao", guideId: "caio", date: DATE, time: "20:30", seats: 10, weeks: 4 },
    ]);
  });

  it("trocar o passeio traz o horário, as vagas e o guia de costume", async () => {
    const user = open(HOME);
    await fill(user);
    const inside = within(dialog());
    await user.selectOptions(inside.getByLabelText("Passeio"), "familia");
    expect(inside.getByLabelText("Vagas")).toHaveValue(12);
    expect(inside.getByLabelText("Horário")).toHaveValue("20:00");
    expect(inside.getByLabelText("Guia")).toHaveDisplayValue("Bia Santos");
    expect(inside.getByLabelText("Data")).toHaveValue(DATE); // a data escolhida continua
  });

  it("se o servidor recusar, mostra o motivo e guarda o que foi escrito", async () => {
    answerOpening({ error: "Quem guia já tem um passeio nesta noite" }, 409);
    const user = open(HOME);
    await fill(user);
    await user.click(within(dialog()).getByRole("button", { name: "Abrir noite" }));
    expect(await within(dialog()).findByRole("alert")).toHaveTextContent("já tem um passeio");
    expect(within(dialog()).getByLabelText("Data")).toHaveValue(DATE);

    const details = { time: "O passeio começa entre 17h e 5h" };
    answerOpening({ error: "Confira os campos", details }, 400);
    await user.click(within(dialog()).getByRole("button", { name: "Abrir noite" }));
    expect(await within(dialog()).findByText(details.time)).toBeInTheDocument();
    expect(within(dialog()).getByLabelText("Horário")).toBeInvalid();
  });

  it("no calendário, o dia já vem preenchido, e dias passados não têm o botão", async () => {
    answerAgenda(() => []);
    const user = open(AGENDA);
    const label = `Abrir uma noite em ${formatShortDate(TODAY)}`;
    await user.click(await screen.findByRole("button", { name: label }));
    expect(await within(dialog()).findByLabelText("Data")).toHaveValue(TODAY);
    await user.click(within(dialog()).getByRole("button", { name: "Voltar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(sent).toEqual([]);

    const daysLeft = screen.getAllByRole("button", { name: /^Abrir uma noite em/ });
    const all = new Date(Date.UTC(Number(MONTH.slice(0, 4)), Number(MONTH.slice(5)), 0));
    expect(daysLeft).toHaveLength(all.getUTCDate() - Number(TODAY.slice(8)) + 1);
  });
});
