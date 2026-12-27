import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import AccessLayout from "../../layouts/AccessLayout";
import AccountLayout from "../../layouts/AccountLayout";
import { renderWithProviders } from "../../test/render";
import { API, server } from "../../test/server";
import Trip from "../Account/Trip";
import Receipt from "../Receipt";
import SignIn from "../SignIn";
import Reserve from ".";

const ANA = {
  id: "ana",
  name: "Ana Lima",
  email: "ana@exemplo.com",
  role: "customer",
  twoFactor: false,
  demoUntil: null as string | null,
};
const ID = "7f6f0f0e-0000-4000-8000-000000000001";
const HERE = "/trilha-celeste/reservar?passeio=observacao&noite=2027-01-15&pessoas=2";

const night = (date: string, freeSeats = 10, id = `site-${date}`) => ({
  id,
  date,
  startsAt: `${date}T23:30:00.000Z`,
  seats: 10,
  freeSeats,
  guide: { name: "Caio Reis" },
  tour: { slug: "observacao", name: "Observação guiada", priceCents: 18000 },
  sky: { status: "too_early" },
});
const BOOKING = {
  id: ID,
  status: "confirmed",
  people: 2,
  unitPriceCents: 18000,
  totalCents: 36000,
  createdAt: "2026-12-25T12:00:00.000Z",
  night: {
    id: "site-2027-01-15",
    date: "2027-01-15",
    startsAt: "2027-01-15T23:30:00.000Z",
    tour: { slug: "observacao", name: "Observação guiada" },
    place: { name: "Alto Paraíso", city: "Alto Paraíso, GO" },
    guide: { name: "Caio Reis" },
  },
};

type Sent = { nightId: string; people: number; idempotencyKey: string; seenPriceCents: number };
let sent: Sent[];
let mine: object[]; // as reservas que o servidor já tem
beforeEach(() => {
  localStorage.clear();
  sent = [];
  mine = [];
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
});

const nightsAre = (...nights: object[]) =>
  server.use(http.get(`${API}/v1/nights`, () => HttpResponse.json({ data: nights })));

// Cada resposta vale para um clique; a última se repete
function bookingAnswers(...answers: (() => Response)[]) {
  server.use(
    http.post("*/v1/bookings", async ({ request }) => {
      sent.push((await request.json()) as Sent);
      return (answers[sent.length - 1] ?? answers[answers.length - 1])();
    }),
    http.get(`*/v1/bookings/${ID}`, () => HttpResponse.json(DETAIL)),
    http.get("*/v1/bookings", () => HttpResponse.json({ data: mine })),
  );
}
// O que só aparece com a reserva aberta
const DETAIL = {
  ...BOOKING,
  travelers: [],
  guideNote: null,
  emergencyContact: null,
  sky: { status: "too_early" },
  cancellation: { allowed: true, answer: "in_time", freeUntil: "2027-01-13T23:30:00.000Z" },
  cancelledAt: null,
  cancelReason: null,
};
const refuse = (error: string) => () => HttpResponse.json({ error }, { status: 409 });
const accept = () => {
  mine = [BOOKING];
  return HttpResponse.json(BOOKING, { status: 201 });
};

function open(me: typeof ANA | null, address = HERE) {
  server.use(
    http.get("*/v1/me", () =>
      me ? HttpResponse.json({ user: me }) : HttpResponse.json({ error: "x" }, { status: 401 }),
    ),
  );
  const Site = createRoutesStub([
    { path: "/trilha-celeste/reservar", Component: Reserve },
    { path: "/trilha-celeste/comprovante", Component: Receipt },
    {
      Component: AccountLayout,
      children: [{ path: "/trilha-celeste/conta/viagem", Component: Trip }],
    },
    {
      Component: AccessLayout,
      children: [{ path: "/trilha-celeste/entrar", Component: SignIn }],
    },
  ]);
  renderWithProviders(<Site initialEntries={[address]} />);
  return userEvent.setup();
}
const confirm = () => screen.findByRole("button", { name: "Confirmar reserva" });

describe("Reservar", () => {
  it("mostra o resumo, reserva, e a viagem abre na conta", async () => {
    nightsAre(night("2027-01-15"));
    bookingAnswers(accept);
    const user = open(ANA);

    const button = await confirm();
    expect(document.body).toHaveTextContent("sexta-feira, 15 de janeiro, 20h30");
    expect(document.body).toHaveTextContent(/Total no diaR\$\s360/);
    await user.click(button);

    expect(
      await screen.findByRole("heading", { name: "Sua noite está reservada" }),
    ).toBeInTheDocument();
    expect(screen.getByText("7F6F0F0E")).toBeInTheDocument();
    expect(sent).toEqual([
      {
        nightId: "site-2027-01-15",
        people: 2,
        seenPriceCents: 18000,
        idempotencyKey: expect.any(String),
      },
    ]);

    await user.click(screen.getByRole("link", { name: "Ver a viagem" }));
    expect(await screen.findByRole("heading", { name: "Roteiro da noite" })).toBeInTheDocument();
  });

  it("sem resposta do servidor, tentar de novo usa a mesma chave", async () => {
    nightsAre(night("2027-01-15"));
    bookingAnswers(() => HttpResponse.error(), accept);
    const user = open(ANA);

    await user.click(await confirm());
    expect(await screen.findByRole("alert")).toHaveTextContent("Não conseguimos falar");
    await user.click(await confirm());

    await screen.findByRole("heading", { name: "Sua noite está reservada" });
    expect(sent).toHaveLength(2);
    expect(sent[0].idempotencyKey).toBe(sent[1].idempotencyKey);
  });

  it("se lotou no último segundo, avisa e oferece só as noites em que o grupo cabe", async () => {
    nightsAre(night("2027-01-15"), night("2027-01-16", 1), night("2027-01-17"));
    bookingAnswers(() => {
      nightsAre(night("2027-01-15", 0), night("2027-01-16", 1), night("2027-01-17"));
      return refuse("Esta noite acabou de lotar. Escolha outra.")();
    });
    const user = open(ANA);

    await user.click(await confirm());
    expect(
      await screen.findByRole("heading", { name: "Não cabe mais o seu grupo" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/16 de janeiro/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: /domingo, 17 de janeiro/ }));
    expect(await confirm()).toBeEnabled();
  });

  it("se o preço mudou no meio, mostra o novo total antes de aceitar", async () => {
    nightsAre(night("2027-01-15"));
    bookingAnswers(() => {
      const changed = night("2027-01-15");
      nightsAre({ ...changed, tour: { ...changed.tour, priceCents: 25000 } });
      return refuse("O preço deste passeio acabou de mudar.")();
    }, accept);
    const user = open(ANA);

    await user.click(await confirm());
    expect(await screen.findByRole("alert")).toHaveTextContent("acabou de mudar");
    await waitFor(() => expect(document.body).toHaveTextContent(/Total no diaR\$\s500/));
    await user.click(await confirm());
    await screen.findByRole("heading", { name: "Sua noite está reservada" });
    expect(sent.map(({ seenPriceCents }) => seenPriceCents)).toEqual([18000, 25000]);
    expect(sent[0].idempotencyKey).not.toBe(sent[1].idempotencyKey);
  });

  it("se a reserva já tinha sido feita em outra aba, mostra o comprovante dela", async () => {
    nightsAre(night("2027-01-15"));
    bookingAnswers(() => {
      mine = [BOOKING];
      return refuse("Você já tem uma reserva nesta noite")();
    });
    const user = open(ANA);
    await user.click(await confirm());
    expect(await screen.findByRole("link", { name: "Ver comprovante" })).toHaveAttribute(
      "href",
      `/trilha-celeste/comprovante?reserva=${ID}`,
    );
  });

  it("quem volta para uma noite que já reservou vê isso, mesmo com ela lotada", async () => {
    nightsAre(night("2027-01-15", 0));
    server.use(http.get("*/v1/bookings", () => HttpResponse.json({ data: [BOOKING] })));
    open(ANA);
    expect(await screen.findByRole("heading", { name: "Esta noite já é sua" })).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("quem não entrou faz o login e volta para a mesma noite", async () => {
    nightsAre(night("2027-01-15"));
    const user = open(null);
    server.use(http.post("*/v1/auth/sign-in", () => HttpResponse.json({ user: ANA })));

    await user.click(await screen.findByRole("link", { name: "Entrar" }));
    await user.type(await screen.findByLabelText("E-mail"), "ana@exemplo.com");
    await user.type(screen.getByLabelText("Senha"), "estrela123");
    server.use(http.get("*/v1/me", () => HttpResponse.json({ user: ANA })));
    await user.click(screen.getByRole("button", { name: "Entrar" }));

    expect(await confirm()).toBeInTheDocument();
    expect(document.body).toHaveTextContent("15 de janeiro");
  });

  it("na demonstração, reserva a noite da própria cópia", async () => {
    const demo = { ...ANA, demoUntil: "2026-12-26T15:00:00.000Z" };
    nightsAre(night("2027-01-15"));
    bookingAnswers(accept);
    const user = open(null);
    server.use(
      http.post("*/v1/auth/demo", () => HttpResponse.json({ user: demo })),
      http.get("*/v1/me/nights", () =>
        HttpResponse.json({ data: [night("2027-01-15", 10, "copia")] }),
      ),
    );
    const enter = await screen.findByRole("button", { name: "Testar como cliente" });
    server.use(http.get("*/v1/me", () => HttpResponse.json({ user: demo })));
    await user.click(enter);

    await user.click(await confirm());
    await screen.findByRole("heading", { name: "Sua noite está reservada" });
    expect(sent[0].nightId).toBe("copia");
  });

  it("guia não reserva", async () => {
    nightsAre(night("2027-01-15"));
    open({ ...ANA, role: "guide" });
    expect(await screen.findByRole("heading", { name: "Só clientes reservam" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Confirmar reserva" })).not.toBeInTheDocument();
  });

  it("uma noite que não está mais aberta oferece outras", async () => {
    nightsAre(night("2027-01-17"));
    open(ANA);
    expect(await screen.findByRole("alert")).toHaveTextContent("não está mais aberta");
    expect(screen.getByRole("link", { name: /17 de janeiro/ })).toBeInTheDocument();
  });

  it("sem escolha no endereço, leva aos passeios", async () => {
    nightsAre();
    open(ANA, "/trilha-celeste/reservar?passeio=nada");
    expect(await screen.findByRole("link", { name: "Ver os passeios" })).toBeInTheDocument();
  });
});

describe("Comprovante", () => {
  it("de outra pessoa, ou inexistente: não encontrada", async () => {
    server.use(
      http.get("*/v1/bookings/:id", () => HttpResponse.json({ error: "x" }, { status: 404 })),
    );
    open(ANA, `/trilha-celeste/comprovante?reserva=${ID}`);
    expect(
      await screen.findByRole("heading", { name: "Reserva não encontrada" }),
    ).toBeInTheDocument();
  });
});
