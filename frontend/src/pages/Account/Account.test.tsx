import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import AccountLayout from "../../layouts/AccountLayout";
import { addDays, todayInBrasilia } from "../../lib/format";
import { renderWithProviders } from "../../test/render";
import { API, server } from "../../test/server";
import type { BookingDetail } from "../../services/types";
import Account from ".";
import Details from "./Details";
import Messages from "./Messages";
import Trip from "./Trip";
import Trips from "./Trips";

const ANA = {
  id: "ana",
  name: "Ana Lima",
  email: "ana@exemplo.com",
  role: "customer",
  twoFactor: false,
  demoUntil: null as string | null,
};
const TODAY = todayInBrasilia();
const HOME = "/trilha-celeste/conta";
const TRIP = `${HOME}/viagem?reserva=r1`;

function booking(id: string, days: number, changes: Partial<BookingDetail> = {}): BookingDetail {
  const date = addDays(TODAY, days);
  return {
    id,
    status: "confirmed",
    people: 2,
    unitPriceCents: 18000,
    totalCents: 36000,
    createdAt: "2026-12-25T12:00:00.000Z",
    night: {
      id: `night-${id}`,
      date,
      startsAt: `${date}T23:30:00.000Z`,
      tour: { slug: "observacao", name: "Observação guiada" },
      place: { name: "Alto Paraíso", city: "Alto Paraíso, GO" },
      guide: { name: "Caio Reis" },
    },
    travelers: [],
    guideNote: null,
    emergencyContact: null,
    sky: { status: "available", score: 8.2, level: "good" },
    cancellation: { allowed: true, answer: "in_time", freeUntil: "2027-01-13T23:30:00.000Z" },
    cancelledAt: null,
    cancelReason: null,
    ...changes,
  };
}
const cancelled = (item: BookingDetail): BookingDetail => ({
  ...item,
  status: "cancelled",
  cancelReason: "customer",
  cancelledAt: "2026-12-25T12:00:00.000Z",
  cancellation: { ...item.cancellation, allowed: false, answer: "already_cancelled" },
});

let mine: BookingDetail[];
beforeEach(() => {
  localStorage.clear();
  mine = [];
  // O jsdom não rola a página, então a função não existe nele
  Element.prototype.scrollIntoView = vi.fn();
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  server.use(
    http.get(`${API}/v1/nights`, () => HttpResponse.json({ data: [] })),
    http.get("*/v1/bookings", () => HttpResponse.json({ data: mine })),
    http.get("*/v1/bookings/:id", ({ params }) => {
      const found = mine.find(({ id }) => id === params.id);
      return found ? HttpResponse.json(found) : HttpResponse.json({ error: "x" }, { status: 404 });
    }),
  );
});

function open(address = HOME, me: typeof ANA | null = ANA) {
  server.use(
    http.get("*/v1/me", () =>
      me ? HttpResponse.json({ user: me }) : HttpResponse.json({ error: "x" }, { status: 401 }),
    ),
  );
  const Site = createRoutesStub([
    {
      Component: AccountLayout,
      children: [
        { path: HOME, Component: Account },
        { path: `${HOME}/viagens`, Component: Trips },
        { path: `${HOME}/viagem`, Component: Trip },
        { path: `${HOME}/mensagens`, Component: Messages },
        { path: `${HOME}/dados`, Component: Details },
      ],
    },
    { path: "/trilha-celeste/entrar", Component: () => <h1>Entre na sua conta</h1> },
    { path: "/trilha-celeste", Component: () => <h1>Site</h1> },
  ]);
  renderWithProviders(<Site initialEntries={[address]} />);
  return userEvent.setup();
}

describe("Início", () => {
  it("destaca a próxima viagem e o que falta fazer. O histórico fica separado", async () => {
    mine = [booking("r2", 9), booking("r1", 1), cancelled(booking("r3", 4))];
    const user = open();

    expect(await screen.findByText("É amanhã")).toBeInTheDocument();
    expect(document.body).toHaveTextContent("Você tem 2 viagens marcadas.");
    expect(await screen.findByRole("img", { name: "Nota do céu: 8,2 de 10" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Dizer quem vai com você/ })).toHaveAttribute(
      "href",
      `${HOME}/viagem?reserva=r1&parte=preparar`,
    );

    await user.click(screen.getByRole("button", { name: "Histórico" }));
    await user.click(screen.getByRole("button", { name: /Observação guiada.*Cancelada/ }));
    expect(screen.queryByText("É amanhã")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Antes da viagem" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Comprovante" })).not.toBeInTheDocument();
  });

  it("sem viagens, convida a escolher uma noite", async () => {
    open();
    expect(await screen.findByRole("link", { name: "Escolher uma noite" })).toHaveAttribute(
      "href",
      "/trilha-celeste/passeios",
    );
  });

  it("o calendário marca as noites com vaga, menos a que já é dela, e filtra pelo dia", async () => {
    const [mineDay, freeDay] = [TODAY, addDays(TODAY, 1)];
    mine = [booking("r1", 0)];
    const night = (id: string, date: string) => ({
      id,
      date,
      startsAt: `${date}T23:30:00.000Z`,
      seats: 10,
      freeSeats: 3,
      guide: { name: "Bia Santos" },
      tour: { slug: "familia", name: "Noite em família", priceCents: 12000 },
      sky: { status: "too_early" },
    });
    server.use(
      http.get(`${API}/v1/nights`, () =>
        HttpResponse.json({ data: [night("night-r1", mineDay), night("n2", freeDay)] }),
      ),
    );
    const user = open();
    await screen.findByRole("heading", { name: "Reserve outra noite" });
    expect(screen.getByRole("button", { name: /sua viagem: Observação guiada$/ })).toBeEnabled();

    if (freeDay.slice(0, 7) !== mineDay.slice(0, 7)) {
      await user.click(screen.getByRole("button", { name: "Próximo mês" }));
    }
    const day = screen.getByRole("button", { name: /1 saída com vaga/ });
    await user.click(day);
    expect(day).toHaveAttribute("aria-pressed", "true");
    const strip = screen.getByRole("region", { name: "Reserve outra noite" });
    expect(within(strip).getAllByRole("link")).toHaveLength(1);
    expect(Element.prototype.scrollIntoView).toHaveBeenCalledOnce();
  });

  it("quem não entrou vai para o login", async () => {
    open(HOME, null);
    expect(await screen.findByRole("heading", { name: "Entre na sua conta" })).toBeInTheDocument();
  });

  it("sair leva de volta ao site", async () => {
    server.use(http.post("*/v1/auth/sign-out", () => new HttpResponse(null, { status: 204 })));
    const user = open();
    await user.click(await screen.findByRole("button", { name: "Sair" }));
    expect(await screen.findByRole("heading", { name: "Site" })).toBeInTheDocument();
  });

  it("a dona sem o código do celular é avisada, e não vê o menu do cliente", async () => {
    open(HOME, { ...ANA, name: "Marina Alves", role: "owner" });
    expect(await screen.findByRole("link", { name: "Ativar o código" })).toHaveAttribute(
      "href",
      `${HOME}/dados`,
    );
    expect(screen.queryByRole("link", { name: "Viagens" })).not.toBeInTheDocument();
  });
});

describe("A viagem", () => {
  it("cancela só depois de confirmar, e mostra que foi cancelada", async () => {
    mine = [booking("r1", 5)];
    const cancel = vi.fn();
    server.use(
      http.post("*/v1/bookings/r1/cancel", () => {
        cancel();
        mine = [cancelled(mine[0])];
        return HttpResponse.json(mine[0]);
      }),
    );
    const user = open(`${TRIP}&parte=reserva`);

    await user.click(await screen.findByRole("button", { name: "Cancelar reserva" }));
    expect(screen.getByRole("button", { name: "Manter viagem" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(cancel).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Cancelar reserva" }));
    await user.click(screen.getByRole("button", { name: "Sim, cancelar" }));
    expect(await screen.findByRole("heading", { name: "Viagem cancelada" })).toBeInTheDocument();
    expect(cancel).toHaveBeenCalledOnce();
    expect(screen.queryByRole("button", { name: "Preparar" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Cancelamento" })).not.toBeInTheDocument();
  });

  it("se o prazo acabou com a tela aberta, mostra a recusa do servidor", async () => {
    mine = [booking("r1", 2)];
    server.use(
      http.post("*/v1/bookings/r1/cancel", () => {
        const cancellation = {
          ...mine[0].cancellation,
          allowed: false,
          answer: "too_late",
        } as const;
        mine = [{ ...mine[0], cancellation }];
        return HttpResponse.json({ error: "Faltam menos de 48 horas." }, { status: 409 });
      }),
    );
    const user = open(`${TRIP}&parte=reserva`);
    await user.click(await screen.findByRole("button", { name: "Cancelar reserva" }));
    await user.click(screen.getByRole("button", { name: "Sim, cancelar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Faltam menos de 48 horas.");
    expect(await screen.findByRole("link", { name: "Falar com a agência" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancelar reserva" })).not.toBeInTheDocument();
  });

  it("com céu fechado, o aviso leva ao cancelamento", async () => {
    mine = [
      booking("r1", 0, {
        sky: { status: "available", score: 2.8, level: "poor" },
        cancellation: { allowed: true, answer: "bad_sky", freeUntil: "2026-12-23T23:30:00.000Z" },
      }),
    ];
    const user = open(TRIP);
    await user.click(await screen.findByRole("button", { name: "Ver como cancelar" }));
    expect(screen.getByRole("button", { name: "Cancelar reserva" })).toBeInTheDocument();
    expect(document.body).toHaveTextContent("a previsão é de céu fechado");
  });

  it("guarda quem vai, e mostra cada erro no seu campo", async () => {
    mine = [booking("r1", 5)];
    const sent: object[] = [];
    server.use(
      http.put("*/v1/bookings/r1/travelers", async ({ request }) => {
        const body = (await request.json()) as { travelers: string[] };
        sent.push(body);
        if (!body.travelers[1]) {
          const details = { "travelers.1": "Escreva o nome de quem vai" };
          return HttpResponse.json({ error: "x", details }, { status: 400 });
        }
        mine = [{ ...mine[0], travelers: body.travelers }];
        return HttpResponse.json(mine[0]);
      }),
    );
    const user = open(`${TRIP}&parte=preparar`);
    expect(await screen.findByLabelText("Responsável")).toHaveValue("Ana Lima");
    await user.click(screen.getByRole("button", { name: "Salvar quem vai" }));
    const second = screen.getByLabelText("Pessoa 2");
    await waitFor(() => expect(second).toHaveAccessibleDescription("Escreva o nome de quem vai"));

    await user.type(second, "Lia Lima");
    await user.type(screen.getByLabelText(/Recado para o guia/), "Vamos com criança");
    await user.click(screen.getByRole("button", { name: "Salvar quem vai" }));
    expect(await screen.findByText(/^Salvo\./)).toBeInTheDocument();
    expect(sent[1]).toEqual({
      travelers: ["Ana Lima", "Lia Lima"],
      guideNote: "Vamos com criança",
    });
  });

  it("o que já está separado continua marcado ao voltar", async () => {
    mine = [booking("r1", 5)];
    const user = open(`${TRIP}&parte=preparar`);
    await user.click(await screen.findByRole("checkbox", { name: "Repelente" }));
    expect(screen.getByText("1 de 3 separados")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Roteiro" }));
    await user.click(screen.getByRole("button", { name: "Preparar" }));
    expect(screen.getByRole("checkbox", { name: "Repelente" })).toBeChecked();
  });

  it("de outra pessoa, ou inexistente: não encontrada", async () => {
    open(`${HOME}/viagem?reserva=outra`);
    expect(await screen.findByRole("heading", { name: "Viagem não encontrada" })).toBeVisible();
  });
});

it("Minhas viagens separa as próximas do histórico", async () => {
  mine = [booking("r1", 5), booking("r2", -5), cancelled(booking("r3", 2))];
  const user = open(`${HOME}/viagens`);
  expect(await screen.findByRole("button", { name: "Próximas (1)" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Observação guiada/ })).toHaveAttribute("href", TRIP);
  await user.click(screen.getByRole("button", { name: "Histórico (2)" }));
  expect(screen.getAllByRole("link", { name: /Observação guiada/ })).toHaveLength(2);
});

describe("Mensagens", () => {
  const MAIL = `${HOME}/mensagens`;
  const message = (id: string, changes = {}) => ({
    id,
    kind: "booking_confirmed",
    status: "simulated",
    date: "2026-12-26T15:00:00.000Z",
    subject: "Reserva confirmada: Observação guiada",
    text: `Olá, Ana!\n\nRoteiro: https://site.exemplo${TRIP}`,
    ...changes,
  });
  const inbox = (list: object[]) =>
    server.use(http.get("*/v1/messages", () => HttpResponse.json({ data: list })));

  it("mostra a mais nova, avisa que é simulada e abre outra pela lista", async () => {
    inbox([
      message("m2", { kind: "booking_cancelled", subject: "Reserva cancelada: Observação guiada" }),
      message("m1", { status: "sent" }),
    ]);
    const user = open(MAIL);

    expect(await screen.findByRole("heading", { name: /Reserva cancelada/ })).toBeInTheDocument();
    expect(document.body).toHaveTextContent("nada foi enviado");
    expect(document.body).toHaveTextContent("Para ana@exemplo.com");

    await user.click(screen.getByRole("link", { name: /Reserva confirmada.*Enviado/ }));
    expect(await screen.findByRole("heading", { name: /Reserva confirmada/ })).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("nada foi enviado");
    expect(screen.getByRole("link", { name: `site.exemplo${HOME}/viagem` })).toHaveAttribute(
      "href",
      `https://site.exemplo${TRIP}`,
    );
  });

  it("vazia, convida a reservar", async () => {
    inbox([]);
    open(MAIL);
    expect(await screen.findByText("Nenhuma mensagem ainda")).toBeInTheDocument();
  });

  it("se falhar, dá para tentar de novo", async () => {
    server.use(http.get("*/v1/messages", () => HttpResponse.json({}, { status: 403 })));
    const user = open(MAIL);
    const again = await screen.findByRole("button", { name: "Tentar de novo" });
    inbox([message("m1")]);
    await user.click(again);
    expect(await screen.findByRole("heading", { name: /confirmada/ })).toBeInTheDocument();
  });

  it("a equipe não tem esta tela", async () => {
    open(MAIL, { ...ANA, role: "guide" });
    await waitFor(() => expect(screen.queryByText("Mensagens")).not.toBeInTheDocument());
    expect(await screen.findByRole("navigation", { name: "Sua conta" })).toBeInTheDocument();
  });
});
