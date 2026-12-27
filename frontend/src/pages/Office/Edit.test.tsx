import { beforeEach, describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import AccountLayout from "../../layouts/AccountLayout";
import { addDays, todayInBrasilia } from "../../lib/format";
import type { NightDetail, OfficeTour } from "../../services/types";
import { agendaNight, answerOverview } from "../../test/agenda";
import { renderWithProviders } from "../../test/render";
import { server } from "../../test/server";
import Night from "./Night";
import Tours from "./Tours";

const MARINA = {
  id: "marina",
  name: "Marina Lopes",
  email: "marina@exemplo.com",
  role: "owner",
  emailConfirmed: true,
  twoFactor: true,
  demoUntil: null,
};
const DATE = addDays(todayInBrasilia(), 20);
const NIGHT: NightDetail = {
  ...agendaNight("n1", DATE, { sky: { status: "too_early" }, takenSeats: 3 }),
  place: { name: "Alto Paraíso", city: "Alto Paraíso, GO" },
  toReceiveCents: 54000,
  receivedCents: 0,
  checkInOpen: false,
  cancelReason: null,
  editable: true,
  bookings: [
    {
      id: "b1",
      status: "confirmed",
      people: 2,
      totalCents: 36000,
      attendance: null,
      payment: null,
      customer: { id: "ana", name: "Ana Exemplo", phone: "(61) 99999-0001" },
      travelers: ["Ana Exemplo", "Leo Exemplo"],
      guideNote: "Vamos com uma criança",
      emergencyContact: { name: "Rui Exemplo", phone: "(61) 99999-0009" },
    },
    {
      id: "b2",
      status: "confirmed",
      people: 1,
      totalCents: 18000,
      attendance: null,
      payment: null,
      customer: { id: "davi", name: "Davi Exemplo", phone: null },
      travelers: [],
      guideNote: null,
      emergencyContact: null,
    },
  ],
};
const TOUR: OfficeTour = {
  slug: "observacao",
  name: "Observação guiada",
  summary: "Uma noite inteira de estrelas no cerrado.",
  priceCents: 18000,
  defaultSeats: 10,
  durationMinutes: 150,
  place: { name: "Alto Paraíso", city: "Alto Paraíso, GO" },
  nextNights: 12,
};

const NIGHT_PAGE = "/trilha-celeste/conta/noite";
const TOURS_PAGE = "/trilha-celeste/conta/passeios";

function open(address: string, me: object = MARINA) {
  server.use(http.get("*/v1/me", () => HttpResponse.json({ user: me })));
  const Site = createRoutesStub([
    {
      Component: AccountLayout,
      children: [
        { path: "/trilha-celeste/conta", Component: () => <h1>Início da conta</h1> },
        { path: NIGHT_PAGE, Component: Night },
        { path: TOURS_PAGE, Component: Tours },
      ],
    },
  ]);
  renderWithProviders(<Site initialEntries={[address]} />);
  return userEvent.setup();
}

const answerNight = (night: NightDetail) =>
  http.get("*/v1/agenda/nights/n1", () => HttpResponse.json(night));

beforeEach(() => {
  // O jsdom não tem janela modal
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const guides = [
    { id: "bia", name: "Bia Santos" },
    { id: "caio", name: "Caio Reis" },
  ];
  server.use(
    answerOverview(),
    answerNight(NIGHT),
    http.get("*/v1/agenda/options", () => HttpResponse.json({ tours: [], guides })),
    http.get("*/v1/agenda/tours", () => HttpResponse.json({ data: [TOUR] })),
  );
});

describe("A página da noite", () => {
  const address = `${NIGHT_PAGE}?noite=n1`;

  it("mostra quem vai, os contatos e quanto receber, dentro de Agenda", async () => {
    open(address);
    expect(await screen.findByRole("heading", { name: NIGHT.tour.name })).toBeInTheDocument();
    const [ana, davi] = screen
      .getAllByRole("heading", { level: 3 })
      .map((heading) => heading.closest("li")!);
    expect(ana).toHaveTextContent(/2 pessoas, R\$\s*360/);
    expect(ana).toHaveTextContent("Ana Exemplo, Leo Exemplo");
    expect(ana).toHaveTextContent("Vamos com uma criança");
    expect(within(ana!).getByRole("link", { name: "(61) 99999-0009" })).toHaveAttribute(
      "href",
      "tel:61999990009",
    );
    expect(davi).toHaveTextContent("Ainda não informados");
    expect(screen.getByText(/^R\$\s*540$/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Agenda" })).toHaveAttribute("aria-current", "page");
  });

  it("muda o horário e diz quantos clientes serão avisados", async () => {
    let sent: unknown;
    server.use(
      http.put("*/v1/agenda/nights/n1", async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ night: NIGHT, notified: 2 });
      }),
    );
    const user = open(address);
    await user.click(await screen.findByRole("button", { name: "Editar noite" }));
    const dialog = screen.getByRole("dialog");
    await within(dialog).findByRole("option", { name: "Bia Santos" });
    expect(dialog).not.toHaveTextContent("receber o novo horário");
    await user.clear(within(dialog).getByLabelText("Horário"));
    await user.type(within(dialog).getByLabelText("Horário"), "21:15");
    expect(dialog).toHaveTextContent("2 clientes vão receber o novo horário");
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText(/Noite atualizada. 2 clientes vão/)).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(sent).toEqual({ time: "21:15", guideId: "caio", seats: 10 });
  });

  it("se o servidor recusar, a janela continua aberta com o motivo", async () => {
    const error = "Quem guia já tem um passeio nesta noite";
    server.use(
      http.put("*/v1/agenda/nights/n1", () => HttpResponse.json({ error }, { status: 409 })),
    );
    const user = open(address);
    await user.click(await screen.findByRole("button", { name: "Editar noite" }));
    const dialog = screen.getByRole("dialog");
    await user.selectOptions(await within(dialog).findByLabelText("Guia"), "Bia Santos");
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(error);
    expect(within(dialog).getByLabelText("Guia")).toHaveDisplayValue("Bia Santos");
  });

  it("uma noite cancelada não tem o botão de editar", async () => {
    server.use(answerNight({ ...NIGHT, status: "cancelled", editable: false, sky: null }));
    open(address);
    expect(await screen.findByText("Cancelada")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Editar noite" })).not.toBeInTheDocument();
  });

  it("uma noite que não existe leva de volta à agenda", async () => {
    server.use(
      http.get("*/v1/agenda/nights/n1", () => HttpResponse.json({ error: "x" }, { status: 404 })),
    );
    open(address);
    expect(await screen.findByText("Noite não encontrada")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para a agenda" })).toBeInTheDocument();
  });
});

describe("Os passeios da agência", () => {
  it("muda o preço em reais e envia em centavos", async () => {
    let sent: unknown;
    server.use(
      http.put("*/v1/agenda/tours/observacao", async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(TOUR);
      }),
    );
    const user = open(TOURS_PAGE);
    await user.click(await screen.findByRole("button", { name: "Editar Observação guiada" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("O preço novo vale só para reservas novas");
    const price = within(dialog).getByLabelText("Preço por pessoa (R$)");
    expect(price).toHaveValue(180);
    await user.clear(price);
    await user.type(price, "250");
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));

    expect(await screen.findByText(/mudança salva/)).toBeInTheDocument();
    expect(sent).toEqual({ priceCents: 25000, defaultSeats: 10, summary: TOUR.summary });
  });

  it.each([TOURS_PAGE, `${NIGHT_PAGE}?noite=n1`])("o guia não entra em %s", async (address) => {
    open(address, { ...MARINA, role: "guide" });
    expect(await screen.findByText("Início da conta")).toBeInTheDocument();
  });
});
