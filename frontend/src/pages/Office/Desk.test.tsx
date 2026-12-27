import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub, useLocation } from "react-router";
import AccountLayout from "../../layouts/AccountLayout";
import { addDays, todayInBrasilia } from "../../lib/format";
import type { DeskBooking, DeskBookingDetail, DeskCustomer, Night } from "../../services/types";
import { answerOverview } from "../../test/agenda";
import { renderWithProviders } from "../../test/render";
import { server } from "../../test/server";
import Bookings from "./Bookings";
import Customer from "./Customer";
import Customers from "./Customers";

const MARINA = {
  id: "marina",
  name: "Marina Lopes",
  email: "marina@exemplo.com",
  role: "owner",
  emailConfirmed: true,
  twoFactor: true,
  demoUntil: null,
};
const YESTERDAY = addDays(todayInBrasilia(), -1);
const BOOKING: DeskBooking = {
  id: "b1",
  code: "A1B2C3D4",
  status: "confirmed",
  people: 2,
  unitPriceCents: 18000,
  totalCents: 36000,
  createdAt: "2026-12-01T12:00:00.000Z",
  customer: {
    id: "ana",
    name: "Ana Exemplo",
    email: "ana@exemplo.com",
    phone: "(61) 99999-0001",
  },
  night: {
    id: "n1",
    date: YESTERDAY,
    startsAt: `${YESTERDAY}T23:30:00.000Z`,
    tour: { slug: "observacao", name: "Observação guiada" },
    place: { name: "Alto Paraíso", city: "Alto Paraíso, GO" },
    guide: { name: "Caio Reis" },
  },
  attendance: null,
  payment: null,
  checkInOpen: true,
};
const DETAIL: DeskBookingDetail = {
  ...BOOKING,
  travelers: ["Ana Exemplo", "Leo Exemplo"],
  guideNote: null,
  emergencyContact: null,
  cancelledAt: null,
  cancelReason: null,
  cancellable: false,
  reschedule: null,
  undonePayments: [],
};
const PAYMENT = {
  amountCents: 36000,
  method: "pix" as const,
  date: "2026-12-26T00:10:00.000Z",
  receivedBy: "Marina Lopes",
};
const ANA: DeskCustomer = {
  id: "ana",
  name: "Ana Exemplo",
  email: "ana@exemplo.com",
  phone: "(61) 99999-0001",
  trips: 1,
  missed: 0,
  paidCents: 36000,
  lastTrip: YESTERDAY,
  nextTrip: null,
};
const TOMORROW = addDays(todayInBrasilia(), 1);
const NIGHT: Night = {
  id: "n2",
  date: TOMORROW,
  startsAt: `${TOMORROW}T23:30:00.000Z`,
  seats: 10,
  freeSeats: 3,
  guide: { name: "Bia Santos" },
  tour: { slug: "observacao", name: "Observação guiada", priceCents: 18000 },
  sky: { status: "too_early" },
};

const page = <T,>(data: T[], total = data.length) => ({ data, page: 1, pageSize: 20, total });
const BOOKINGS_PAGE = "/trilha-celeste/conta/reservas";
const CUSTOMERS_PAGE = "/trilha-celeste/conta/clientes";

const Address = () => <output data-testid="address">{useLocation().search}</output>;

function open(address: string, me: object = MARINA) {
  server.use(http.get("*/v1/me", () => HttpResponse.json({ user: me })));
  const withAddress = (Page: () => React.ReactNode) => () => (
    <>
      <Page />
      <Address />
    </>
  );
  const Site = createRoutesStub([
    {
      Component: AccountLayout,
      children: [
        { path: "/trilha-celeste/conta", Component: () => <h1>Início da conta</h1> },
        { path: BOOKINGS_PAGE, Component: withAddress(Bookings) },
        { path: CUSTOMERS_PAGE, Component: withAddress(Customers) },
        { path: "/trilha-celeste/conta/cliente", Component: Customer },
      ],
    },
  ]);
  renderWithProviders(<Site initialEntries={[address]} />);
  return userEvent.setup();
}

let asked: URLSearchParams[] = [];
beforeEach(() => {
  asked = [];
  // O jsdom não tem janela modal
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  server.use(
    answerOverview(),
    http.get("*/v1/agenda/bookings", ({ request }) => {
      asked.push(new URL(request.url).searchParams);
      return HttpResponse.json(page([BOOKING], 45));
    }),
    http.get("*/v1/agenda/bookings/b1", () => HttpResponse.json(DETAIL)),
    http.get("*/v1/agenda/customers", () => HttpResponse.json(page([ANA]))),
    http.get("*/v1/nights", () => HttpResponse.json({ data: [NIGHT] })),
  );
});

describe("a lista de reservas", () => {
  it("guarda os filtros no endereço, pergunta ao servidor e volta à primeira página", async () => {
    const user = open(`${BOOKINGS_PAGE}?pagina=2`);
    expect(await screen.findByText("45 reservas")).toBeInTheDocument();
    expect(asked.at(-1)?.get("page")).toBe("2");

    await user.selectOptions(screen.getByLabelText("Quando"), "Passadas");
    await user.type(screen.getByLabelText("Buscar"), "ana");
    await waitFor(() => expect(asked.at(-1)?.get("search")).toBe("ana"));
    expect(asked.at(-1)?.get("period")).toBe("past");
    expect(asked.at(-1)?.get("page")).toBe("1");
    expect(screen.getByTestId("address")).toHaveTextContent("?periodo=passadas&busca=ana");
    // A planilha leva os mesmos filtros
    expect(screen.getByRole("link", { name: "Baixar planilha" })).toHaveAttribute(
      "href",
      expect.stringContaining("search=ana&period=past"),
    );
    // Digitar rápido não vira um pedido por letra
    expect(asked.some((query) => query.get("search") === "a")).toBe(false);
  });

  it("quem não é a dona volta para o início da conta", async () => {
    open(BOOKINGS_PAGE, { ...MARINA, role: "guide" });
    expect(await screen.findByRole("heading", { name: "Início da conta" })).toBeInTheDocument();
    expect(asked).toEqual([]);
  });
});

describe("receber e marcar presença", () => {
  it("recebe em Pix, conta quem recebeu e só então oferece desfazer", async () => {
    let sent: unknown;
    const paid = { ...DETAIL, attendance: "came", payment: PAYMENT };
    server.use(
      http.post("*/v1/agenda/bookings/b1/payment", async ({ request }) => {
        sent = await request.json();
        server.use(http.get("*/v1/agenda/bookings/b1", () => HttpResponse.json(paid)));
        return HttpResponse.json(paid);
      }),
    );
    const user = open(BOOKINGS_PAGE);
    await user.click(await screen.findByRole("button", { name: /^Ana Exemplo/ }));
    const dialog = screen.getByRole("dialog");
    expect(await within(dialog).findByText("Ana Exemplo, Leo Exemplo")).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: /Desfazer/ })).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Pix" }));

    const state = await within(dialog).findByText(/^Pago: .+ Recebido por Marina Lopes/);
    expect(sent).toEqual({ method: "pix" }); // o valor quem sabe é o servidor
    await waitFor(() => expect(state).toHaveFocus());
    expect(within(dialog).getByRole("button", { name: "Desfazer pagamento" })).toBeEnabled();
    expect(within(dialog).queryByRole("button", { name: "Pix" })).not.toBeInTheDocument();
  });

  it("mostra a recusa do servidor e os pagamentos desfeitos", async () => {
    const undone = { ...PAYMENT, undoneAt: "2026-12-26T01:00:00.000Z", undoneBy: "Marina Lopes" };
    server.use(
      http.get("*/v1/agenda/bookings/b1", () =>
        HttpResponse.json({ ...DETAIL, undonePayments: [undone] }),
      ),
      http.put("*/v1/agenda/bookings/b1/attendance", () =>
        HttpResponse.json({ error: "Esta reserva já está paga" }, { status: 409 }),
      ),
    );
    const user = open(`${BOOKINGS_PAGE}?reserva=b1`);
    expect(await screen.findByText("1 pagamento desfeito")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Marcar falta" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Esta reserva já está paga");
  });

  it("antes do dia, só dá para cancelar, e pede confirmação", async () => {
    const cancel = vi.fn();
    const future = { ...DETAIL, checkInOpen: false, cancellable: true };
    server.use(
      http.get("*/v1/agenda/bookings/b1", () => HttpResponse.json(future)),
      http.post("*/v1/agenda/bookings/b1/cancel", () => {
        cancel();
        const answer = { ...future, status: "cancelled", cancellable: false };
        server.use(http.get("*/v1/agenda/bookings/b1", () => HttpResponse.json(answer)));
        return HttpResponse.json(answer);
      }),
    );
    const user = open(`${BOOKINGS_PAGE}?reserva=b1`);
    await user.click(await screen.findByRole("button", { name: "Cancelar reserva" }));
    expect(screen.queryByRole("button", { name: "Pix" })).not.toBeInTheDocument();
    expect(cancel).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Cancelar a reserva" }));
    const dialog = screen.getByRole("dialog");
    expect(await within(dialog).findByText("Cancelada")).toBeInTheDocument();
    expect(cancel).toHaveBeenCalledTimes(1);
  });
});

describe("reservar por alguém", () => {
  it("escolhe quem já é cliente e manda o preço que apareceu", async () => {
    let sent: Record<string, unknown> = {};
    server.use(
      http.post("*/v1/agenda/bookings", async ({ request }) => {
        sent = (await request.json()) as typeof sent;
        return HttpResponse.json(DETAIL, { status: 201 });
      }),
    );
    const user = open(BOOKINGS_PAGE);
    await user.click(await screen.findByRole("button", { name: "Nova reserva" }));
    const dialog = screen.getByRole("dialog");
    // Só há 3 vagas: não oferece grupo maior
    const people = await within(dialog).findByLabelText("Pessoas");
    expect(within(people).getAllByRole("option")).toHaveLength(3);
    await user.click(within(dialog).getByRole("button", { name: "Reservar" }));
    expect(within(dialog).getByText("Escolha o cliente")).toBeInTheDocument();

    await user.click(await within(dialog).findByRole("button", { name: /Ana Exemplo/ }));
    await user.selectOptions(people, "3 pessoas");
    await user.click(within(dialog).getByRole("button", { name: "Reservar" }));
    expect(await screen.findByText(/^Reserva feita para Ana Exemplo/)).toBeInTheDocument();
    expect(sent).toEqual({
      nightId: "n2",
      people: 3,
      seenPriceCents: 18000,
      customerId: "ana",
      idempotencyKey: expect.any(String),
    });
  });

  it("e-mail repetido aparece no campo. Tentar igual usa a mesma chave, e mudar usa outra", async () => {
    const keys: string[] = [];
    const message = "Esse e-mail já tem cadastro. Escolha a pessoa na busca.";
    server.use(
      http.post("*/v1/agenda/bookings", async ({ request }) => {
        keys.push(((await request.json()) as { idempotencyKey: string }).idempotencyKey);
        const details = { email: message };
        return HttpResponse.json({ error: message, details }, { status: 409 });
      }),
    );
    const user = open(BOOKINGS_PAGE);
    await user.click(await screen.findByRole("button", { name: "Nova reserva" }));
    await user.click(await screen.findByRole("button", { name: "Cliente novo" }));
    await user.type(screen.getByLabelText("Nome e sobrenome"), "Rita Exemplo");
    await user.type(screen.getByLabelText("E-mail"), "rita@exemplo.com");
    await user.type(screen.getByLabelText("WhatsApp"), "62999990077");
    const book = () => user.click(screen.getByRole("button", { name: "Reservar" }));
    await book();
    expect(await screen.findByText(message)).toBeInTheDocument();
    await book();
    await waitFor(() => expect(keys).toHaveLength(2));
    await user.type(screen.getByLabelText("E-mail"), ".br");
    await waitFor(() => expect(screen.getByRole("button", { name: "Reservar" })).toBeEnabled());
    await book();
    await waitFor(() => expect(keys).toHaveLength(3));
    expect(keys[1]).toBe(keys[0]);
    expect(keys[2]).not.toBe(keys[0]);
  });
});

describe("clientes", () => {
  it("a lista leva à ficha, com o que já pagou e as reservas", async () => {
    server.use(
      http.get("*/v1/agenda/customers/ana", () =>
        HttpResponse.json({
          ...ANA,
          city: "Brasília",
          since: "2026-11-02T12:00:00.000Z",
          emergencyContact: null,
          bookings: [{ ...BOOKING, attendance: "came", payment: PAYMENT }],
        }),
      ),
    );
    const user = open(CUSTOMERS_PAGE);
    await user.click(await screen.findByRole("link", { name: "Ana Exemplo" }));
    expect(await screen.findByText("Cliente desde novembro de 2026")).toBeInTheDocument();
    expect(screen.getByText("Paga, Pix")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Clientes" })).toHaveAttribute("aria-current", "page");
  });

  it("um cliente que não existe", async () => {
    server.use(
      http.get("*/v1/agenda/customers/x", () =>
        HttpResponse.json({ error: "Cliente não encontrado" }, { status: 404 }),
      ),
    );
    open("/trilha-celeste/conta/cliente?cliente=x");
    expect(
      await screen.findByRole("heading", { name: "Cliente não encontrado" }),
    ).toBeInTheDocument();
  });
});
