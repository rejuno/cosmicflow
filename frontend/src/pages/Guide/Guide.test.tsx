import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import AccountLayout from "../../layouts/AccountLayout";
import { addDays, todayInBrasilia } from "../../lib/format";
import type { GuideHome, NightDetail } from "../../services/types";
import { agendaNight, answerOverview, NO_WORK } from "../../test/agenda";
import { renderWithProviders } from "../../test/render";
import { server } from "../../test/server";
import Account from "../Account";
import Night from "../Office/Night";
import DaysOff from "./DaysOff";
import NightsDone from "./NightsDone";

const CAIO = {
  id: "caio",
  name: "Caio Reis",
  email: "caio@exemplo.com",
  role: "guide",
  emailConfirmed: true,
  twoFactor: false,
  demoUntil: null,
};
const HOME = "/trilha-celeste/conta";
const NIGHT_PAGE = `${HOME}/noite`;
const TODAY = todayInBrasilia();
const guest = (id: string, name: string, people: number): NightDetail["bookings"][number] => ({
  id,
  status: "confirmed",
  people,
  totalCents: people * 18000,
  attendance: null,
  payment: null,
  customer: { id, name, phone: "(61) 99999-0001" },
  travelers: [],
  guideNote: null,
  emergencyContact: null,
});
const NIGHT: NightDetail = {
  ...agendaNight("n1", TODAY, { takenSeats: 3 }),
  place: { name: "Alto Paraíso", city: "Alto Paraíso, GO" },
  toReceiveCents: 54000,
  receivedCents: 0,
  checkInOpen: true,
  cancelReason: null,
  editable: true,
  work: { ...NO_WORK, prep: [{ item: "telescope", label: "Telescópio", done: false }] },
  bookings: [guest("b1", "Ana Exemplo", 2), guest("b2", "Davi Exemplo", 1)],
};
const EMPTY: GuideHome = { nights: [], toReport: [] };

function open(address: string, me: object = CAIO) {
  server.use(http.get("*/v1/me", () => HttpResponse.json({ user: me })));
  const Stub = createRoutesStub([
    {
      Component: AccountLayout,
      children: [
        { path: HOME, Component: Account },
        { path: NIGHT_PAGE, Component: Night },
        { path: `${HOME}/noites-feitas`, Component: NightsDone },
        { path: `${HOME}/folgas`, Component: DaysOff },
      ],
    },
  ]);
  return renderWithProviders(<Stub initialEntries={[address]} />);
}
// O servidor de mentira guarda a noite: cada mudança aparece na próxima leitura
function serveNight(start: NightDetail = NIGHT) {
  const state = { night: start };
  server.use(
    http.get("*/v1/agenda/nights/n1", () => HttpResponse.json(state.night)),
    http.get("*/v1/guide", () => HttpResponse.json(EMPTY)),
  );
  return state;
}

beforeEach(() => {
  localStorage.clear();
  // O jsdom não tem janela modal
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  server.use(http.get("*/v1/forecast*", () => HttpResponse.json({}, { status: 503 })));
});

describe("início do guia", () => {
  it("mostra a próxima saída e o que precisa dele", async () => {
    const date = addDays(TODAY, 1);
    server.use(
      http.get("*/v1/guide", () =>
        HttpResponse.json({
          nights: [
            {
              ...agendaNight("n1", date, { sky: { status: "too_early" } }),
              durationMinutes: 150,
              prep: { done: 1, total: 5 },
              swapWaiting: false,
              skyAlert: true,
            },
          ],
          toReport: [{ id: "n0", date: addDays(TODAY, -2), tour: "Noite de meteoros" }],
        } satisfies GuideHome),
      ),
    );
    open(HOME);
    expect(await screen.findByText("1 saída e 4 pessoas nos próximos 7 dias.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Céu ruim em/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /1 de 5 itens/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Falta o relatório/ })).toHaveAttribute(
      "href",
      `${NIGHT_PAGE}?noite=n0&parte=relatorio`,
    );
  });

  it("a luz vermelha fica ligada até ele desligar", async () => {
    server.use(http.get("*/v1/guide", () => HttpResponse.json(EMPTY)));
    const { unmount } = open(HOME);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Luz vermelha" }));
    expect(document.querySelector(".system--red")).toBeInTheDocument();
    unmount();

    open(HOME);
    const button = await screen.findByRole("button", { name: "Luz vermelha" });
    expect(button).toHaveAttribute("aria-pressed", "true");
    await user.click(button);
    expect(document.querySelector(".system--red")).not.toBeInTheDocument();
  });
});

describe("a noite do guia", () => {
  it("marca a chegada sem sinal, e envia quando a internet volta", async () => {
    const state = serveNight();
    let online = false;
    server.use(
      http.put("*/v1/guide/bookings/:id/attendance", ({ params }) => {
        if (!online) return HttpResponse.error();
        state.night = {
          ...state.night,
          bookings: state.night.bookings.map((b) =>
            b.id === params.id ? { ...b, attendance: "came" } : b,
          ),
        };
        return HttpResponse.json(state.night);
      }),
    );
    open(`${NIGHT_PAGE}?noite=n1`);
    const user = userEvent.setup();
    const ana = await screen.findByRole("group", { name: "Chegada de Ana Exemplo" });
    await user.click(within(ana).getByRole("button", { name: "Chegou" }));

    expect(screen.getByRole("heading", { name: "2 de 3 chegaram" })).toBeInTheDocument();
    expect(await screen.findByText("1 marca guardada neste celular.")).toBeInTheDocument();
    expect(screen.getByText("Chegou, guardado no celular")).toBeInTheDocument();

    online = true;
    window.dispatchEvent(new Event("online"));
    await waitFor(() => expect(screen.queryByText(/marca guardada/)).not.toBeInTheDocument());
    expect(screen.getByText("Chegou, falta pagar")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "2 de 3 chegaram" })).toBeInTheDocument();
  });

  it("recebe pela forma de pagamento", async () => {
    const state = serveNight();
    let sent: unknown;
    server.use(
      http.post("*/v1/guide/bookings/b1/payment", async ({ request }) => {
        sent = await request.json();
        const [ana, davi] = state.night.bookings;
        state.night = {
          ...state.night,
          bookings: [
            {
              ...ana!,
              attendance: "came",
              payment: { method: "pix", receivedAt: new Date().toISOString() },
            },
            davi!,
          ] as NightDetail["bookings"],
        };
        return HttpResponse.json(state.night);
      }),
    );
    open(`${NIGHT_PAGE}?noite=n1`);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: /Receber .*360/ }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Pix" }));
    expect(await screen.findByText(/Chegou, pago em Pix/)).toBeInTheDocument();
    expect(sent).toEqual({ method: "pix" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.each([
    ["na conta de verdade, abre a conversa da pessoa", null, "5561999990001"],
    ["na demonstração, nunca usa o telefone inventado", "2027-01-01T00:00:00.000Z", ""],
  ])("recado: %s", async (_name, demoUntil, number) => {
    serveNight();
    open(`${NIGHT_PAGE}?noite=n1`, { ...CAIO, demoUntil });
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Recado ao grupo" }));
    const link = within(screen.getByRole("dialog")).getByRole("link", { name: /Ana Exemplo/ });
    const url = new URL(link.getAttribute("href")!);
    expect(url.origin + url.pathname).toBe(`https://wa.me/${number}`);
    expect(url.searchParams.get("text")).toMatch(/^Oi! Aqui é Caio, .*está confirmado/);
  });

  it("pede a troca, e pode desistir", async () => {
    const state = serveNight();
    server.use(
      http.post("*/v1/agenda/nights/n1/swap", async ({ request }) => {
        const { reason } = (await request.json()) as { reason: string };
        const swap = { status: "waiting", guide: "Caio Reis", reason, date: TODAY } as const;
        state.night = { ...state.night, work: { ...state.night.work, swap } };
        return HttpResponse.json(state.night);
      }),
      http.delete("*/v1/agenda/nights/n1/swap", () => {
        state.night = NIGHT;
        return HttpResponse.json(state.night);
      }),
    );
    open(`${NIGHT_PAGE}?noite=n1`);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("button", { name: "Pedir troca de guia" }));
    await user.type(screen.getByLabelText("Motivo"), "Consulta médica");
    await user.click(screen.getByRole("button", { name: "Enviar pedido" }));
    expect(await screen.findByText("Você pediu a troca desta noite.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Pedir troca de guia" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Desistir do pedido" }));
    expect(await screen.findByRole("button", { name: "Pedir troca de guia" })).toBeInTheDocument();
  });

  it("confere o material e envia o relatório", async () => {
    const state = serveNight({ ...NIGHT, work: { ...NIGHT.work, reportOpen: true } });
    let sent: unknown;
    server.use(
      http.put("*/v1/agenda/nights/n1/prep", () => {
        const prep = [{ item: "telescope", label: "Telescópio", done: true }];
        state.night = { ...state.night, work: { ...state.night.work, prep } };
        return HttpResponse.json(state.night);
      }),
      http.put("*/v1/agenda/nights/n1/report", async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json(state.night);
      }),
    );
    open(`${NIGHT_PAGE}?noite=n1&parte=preparo`);
    const user = userEvent.setup();
    await user.click(await screen.findByRole("checkbox", { name: "Telescópio" }));
    expect(await screen.findByText("1 de 1 pronto")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Relatório" }));
    await user.click(screen.getByRole("radio", { name: "Algumas nuvens" }));
    await user.type(screen.getByLabelText("O que deu para ver"), "Saturno e a Lua");
    await user.click(screen.getByRole("button", { name: "Enviar relatório" }));
    expect(await screen.findByText(/Relatório salvo/)).toBeInTheDocument();
    expect(sent).toEqual({ sky: "some_clouds", seen: "Saturno e a Lua" });
  });

  it("a noite de outra pessoa não abre", async () => {
    server.use(
      http.get("*/v1/agenda/nights/n1", () => HttpResponse.json({ error: "Não" }, { status: 403 })),
    );
    open(`${NIGHT_PAGE}?noite=n1`);
    expect(
      await screen.findByRole("heading", { name: "Esta noite não é sua" }),
    ).toBeInTheDocument();
  });
});

describe("noites feitas e folgas", () => {
  it("mostra quem veio e o relatório que falta", async () => {
    server.use(
      http.get("*/v1/guide/nights-done", () =>
        HttpResponse.json({
          numbers: { nights: 2, came: 5, presence: 100, toReport: 1 },
          data: ["clear", null].map((sky, i) => ({
            id: `n${i}`,
            date: addDays(TODAY, -1 - i),
            startsAt: `${addDays(TODAY, -1 - i)}T23:30:00.000Z`,
            tour: { slug: "observacao", name: "Observação guiada no cerrado" },
            people: 3,
            came: 2,
            sky,
          })),
        }),
      ),
    );
    open(`${HOME}/noites-feitas`);
    expect(await screen.findByText("Limpo")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Fazer o relatório/ })).toHaveAttribute(
      "href",
      `${NIGHT_PAGE}?noite=n1&parte=relatorio`,
    );
  });

  it("marca uma folga e explica quando já há passeio", async () => {
    const busy = addDays(TODAY, 3);
    const free = addDays(TODAY, 4);
    const problem = "Você guia Noite de meteoros neste dia. Abra a noite e peça a troca.";
    server.use(
      http.get("*/v1/guide/days-off", () => HttpResponse.json({ data: [] })),
      http.put("*/v1/guide/days-off/:date", ({ params }) =>
        params.date === busy
          ? HttpResponse.json({ error: problem }, { status: 409 })
          : HttpResponse.json({ data: [params.date] }),
      ),
    );
    open(`${HOME}/folgas`);
    const user = userEvent.setup();
    const day = await screen.findByLabelText("Dia");
    await user.type(day, busy);
    await user.click(screen.getByRole("button", { name: "Marcar folga" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("peça a troca");

    await user.clear(day);
    await user.type(day, free);
    await user.click(screen.getByRole("button", { name: "Marcar folga" }));
    expect(await screen.findByRole("button", { name: /^Tirar a folga/ })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("a dona responde", () => {
  const MARINA = { ...CAIO, id: "marina", name: "Marina Lopes", role: "owner", twoFactor: true };

  it("lê o motivo e mantém o guia", async () => {
    const swap = {
      status: "waiting",
      guide: "Caio Reis",
      reason: "Consulta médica",
      date: TODAY,
    } as const;
    const state = serveNight({ ...NIGHT, work: { ...NIGHT.work, swap } });
    server.use(
      answerOverview(),
      http.post("*/v1/agenda/nights/n1/swap/refuse", () => {
        state.night = NIGHT;
        return HttpResponse.json(state.night);
      }),
    );
    open(`${NIGHT_PAGE}?noite=n1`, MARINA);
    expect(await screen.findByText("“Consulta médica”")).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Manter Caio" }));
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "Caio pediu troca" })).not.toBeInTheDocument(),
    );
  });
});
