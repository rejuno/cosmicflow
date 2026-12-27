import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import AccountLayout from "../../layouts/AccountLayout";
import type { NightDetail, NightTarget, Offer } from "../../services/types";
import { agendaNight, answerOverview, NO_WORK } from "../../test/agenda";
import { renderWithProviders } from "../../test/render";
import { server } from "../../test/server";
import Night from "../Office/Night";
import Reschedule from ".";

const CODE = "a".repeat(32);
const OFFER: Offer = {
  bookingId: "b1",
  tour: { slug: "observacao", name: "Observação guiada" },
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
};

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
});

describe("o link do e-mail", () => {
  const answered = vi.fn();
  function open(offer: Offer = OFFER, hash = `#codigo=${CODE}`) {
    answered.mockClear();
    server.use(
      http.post("*/v1/reschedule", () => HttpResponse.json(offer)),
      http.post("*/v1/reschedule/answer", async ({ request }) => {
        answered(await request.json());
        return HttpResponse.json({ status: "confirmed" });
      }),
    );
    const Site = createRoutesStub([{ path: "/trilha-celeste/remarcar", Component: Reschedule }]);
    renderWithProviders(<Site initialEntries={[`/trilha-celeste/remarcar${hash}`]} />);
    return userEvent.setup();
  }

  it("mostra a noite que caiu, a nova e o prazo, e só responde com um clique", async () => {
    const user = open();
    expect(await screen.findByText(/15 de janeiro foi cancelada/)).toHaveTextContent(
      "Previsão de céu fechado",
    );
    expect(screen.getByText("Já guardamos suas 2 vagas em")).toBeInTheDocument();
    expect(answered).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Confirmar esta data" }));
    expect(await screen.findByRole("heading", { name: "Nova data confirmada" })).toBeVisible();
    expect(answered).toHaveBeenCalledWith({ code: CODE, answer: "accept" });
  });

  it("escolhe outra noite, ou cancela depois de confirmar", async () => {
    const user = open({ ...OFFER, night: null });
    await user.click(await screen.findByRole("button", { name: "Mudar para esta noite" }));
    await waitFor(() =>
      expect(answered).toHaveBeenCalledWith({ code: CODE, answer: "choose", nightId: "n3" }),
    );
  });

  it("cancelar pede uma confirmação", async () => {
    const user = open();
    await user.click(await screen.findByRole("button", { name: /Prefiro cancelar/ }));
    expect(answered).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Sim, cancelar" }));
    expect(await screen.findByRole("heading", { name: "Reserva cancelada" })).toBeVisible();
  });

  it("um link usado diz isso, e um sem código nem pergunta ao servidor", async () => {
    open();
    server.use(
      http.post("*/v1/reschedule", () =>
        HttpResponse.json({ error: "Este link já foi usado." }, { status: 410 }),
      ),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("Este link já foi usado.");
  });

  it("sem o código, avisa que está incompleto", async () => {
    open(OFFER, "");
    expect(await screen.findByRole("alert")).toHaveTextContent("incompleto");
  });
});

describe("a dona cancela a noite", () => {
  const NIGHT: NightDetail = {
    ...agendaNight("n1", "2027-01-15"),
    place: { name: "Alto Paraíso", city: "Alto Paraíso, GO" },
    toReceiveCents: 36000,
    receivedCents: 0,
    checkInOpen: false,
    cancelReason: null,
    editable: true,
    work: NO_WORK,
    bookings: [
      {
        id: "b1",
        status: "confirmed",
        people: 4,
        totalCents: 72000,
        attendance: null,
        payment: null,
        customer: { id: "ana", name: "Ana Exemplo", phone: null },
        travelers: [],
        guideNote: null,
        emergencyContact: null,
      },
    ],
  };
  const target = (id: string, changes: Partial<NightTarget>): NightTarget => ({
    id,
    date: "2027-01-22",
    startsAt: "2027-01-22T23:00:00.000Z",
    guide: { name: "Bia Santos" },
    freeSeats: 6,
    sky: { status: "too_early" },
    repeated: 0,
    fits: true,
    ...changes,
  });
  const sent = vi.fn();

  function open(targets: NightTarget[]) {
    sent.mockClear();
    const me = { id: "marina", name: "Marina Lopes", role: "owner", twoFactor: true };
    server.use(
      http.get("*/v1/me", () => HttpResponse.json({ user: { ...me, demoUntil: null } })),
      answerOverview(),
      http.get("*/v1/agenda/nights/n1", () => HttpResponse.json(NIGHT)),
      http.get("*/v1/agenda/nights/n1/targets", () =>
        HttpResponse.json({ people: 4, data: targets }),
      ),
      http.post("*/v1/agenda/nights/n1/cancel", async ({ request }) => {
        sent(await request.json());
        return HttpResponse.json({ notified: 1, movedTo: "n3", emailed: false });
      }),
    );
    const Site = createRoutesStub([
      {
        Component: AccountLayout,
        children: [{ path: "/trilha-celeste/conta/noite", Component: Night }],
      },
    ]);
    renderWithProviders(<Site initialEntries={["/trilha-celeste/conta/noite?noite=n1"]} />);
    return userEvent.setup();
  }

  it("move para a primeira em que o grupo cabe. As outras dizem por que não", async () => {
    const user = open([
      target("n2", { fits: false, freeSeats: 3 }),
      target("n3", { date: "2027-01-29" }),
      target("n4", { fits: false, repeated: 1 }),
    ]);
    await user.click(await screen.findByRole("button", { name: "Cancelar noite" }));
    const dialog = within(screen.getByRole("dialog"));
    await waitFor(() => expect(dialog.getByLabelText(/^Mover todos/)).toBeEnabled());
    await user.click(dialog.getByLabelText(/^Mover todos/));
    expect(dialog.getByRole("option", { name: /só 3 vagas/ })).toBeDisabled();
    expect(dialog.getByRole("option", { name: /já tem reserva/ })).toBeDisabled();
    await user.selectOptions(dialog.getByLabelText("Motivo"), "rain");
    await user.click(dialog.getByRole("button", { name: "Cancelar noite e avisar" }));
    // Sem serviço de e-mail, a dona precisa saber que ninguém foi avisado
    expect(await screen.findByText(/^Noite cancelada\./)).toHaveTextContent("pelo WhatsApp");
    expect(sent).toHaveBeenCalledWith({ reason: "rain", moveTo: "n3" });
  });

  it("se o grupo não cabe em nenhuma, só dá para pedir outra data", async () => {
    const user = open([target("n2", { fits: false, freeSeats: 3 })]);
    await user.click(await screen.findByRole("button", { name: "Cancelar noite" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(await dialog.findByText(/recebe o grupo inteiro: 4 pessoas/)).toBeVisible();
    expect(dialog.getByLabelText(/^Mover todos/)).toBeDisabled();
    await user.click(dialog.getByRole("button", { name: "Cancelar noite e avisar" }));
    await waitFor(() => expect(sent).toHaveBeenCalledWith({ reason: "sky" }));
  });
});
