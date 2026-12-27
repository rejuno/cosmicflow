import { beforeEach, describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import AccountLayout from "../../layouts/AccountLayout";
import type { SkyOffice } from "../../services/types";
import { agendaNight, answerOverview } from "../../test/agenda";
import { renderWithProviders } from "../../test/render";
import { server } from "../../test/server";
import SkyPage from "./Sky";

const MARINA = {
  id: "marina",
  name: "Marina Lopes",
  email: "marina@exemplo.com",
  role: "owner",
  twoFactor: true,
  demoUntil: null,
};
const HOME = "/trilha-celeste/conta";
const POOR = { status: "available", score: 2.1, level: "poor" } as const;

let office: SkyOffice;
let sent: unknown[];
beforeEach(() => {
  sent = [];
  office = {
    limit: 4,
    checkedAt: "2027-01-10T12:00:00.000Z",
    late: false,
    emailed: true,
    risky: [agendaNight("n1", "2027-01-12", { sky: POOR })],
    places: [
      {
        name: "Alto Paraíso",
        days: [
          { date: "2027-01-12", sky: POOR, night: { id: "n1", tour: "Observação guiada" } },
          { date: "2027-01-13", sky: { status: "unavailable" }, night: null },
        ],
      },
    ],
    people: [
      { id: "marina", name: "Marina Lopes", role: "owner", byEmail: true },
      { id: "caio", name: "Caio Reis", role: "guide", byEmail: true },
    ],
    alerts: [],
  };
});

function open(me: object = MARINA) {
  server.use(
    answerOverview(),
    http.get("*/v1/me", () => HttpResponse.json({ user: me })),
    http.get("*/v1/agenda/sky", () => HttpResponse.json(office)),
    http.put("*/v1/agenda/sky/limit", async ({ request }) => {
      const body = (await request.json()) as { limit: number };
      sent.push(body);
      office = { ...office, ...body };
      return HttpResponse.json(office);
    }),
    http.put("*/v1/agenda/sky/people/:id", async ({ request, params }) => {
      const { byEmail } = (await request.json()) as { byEmail: boolean };
      sent.push([params.id, byEmail]);
      office = {
        ...office,
        people: office.people.map((p) => (p.id === params.id ? { ...p, byEmail } : p)),
      };
      return HttpResponse.json(office);
    }),
  );
  const Site = createRoutesStub([
    {
      Component: AccountLayout,
      children: [
        { path: HOME, Component: () => <h1>Início da conta</h1> },
        { path: `${HOME}/ceu`, Component: SkyPage },
      ],
    },
  ]);
  renderWithProviders(<Site initialEntries={[`${HOME}/ceu`]} />);
  return userEvent.setup();
}

describe("Céu e alertas", () => {
  it("a tabela leva à noite marcada, e a noite em risco pede uma decisão", async () => {
    open();
    const cell = await screen.findByRole("link", {
      name: /2,1 fechado, Observação guiada, terça-feira, 12 de janeiro/i,
    });
    expect(cell).toHaveAttribute("href", `${HOME}/noite?noite=n1`);
    expect(screen.getByRole("link", { name: /^Decidir/ })).toHaveAttribute(
      "href",
      `${HOME}/noite?noite=n1`,
    );
    expect(screen.queryByText("O robô está atrasado")).not.toBeInTheDocument();
  });

  it("verificar agora conta o que saiu; repetir diz que não há nada novo", async () => {
    const user = open();
    let alerts = 1;
    server.use(
      http.post("*/v1/agenda/sky/check", () =>
        HttpResponse.json({ nights: 3, alerts: alerts--, improved: 0, unavailable: 0 }),
      ),
    );
    const check = await screen.findByRole("button", { name: "Verificar agora" });
    await user.click(check);
    expect(await screen.findByText(/3 noites conferidas\. 1 alerta novo/)).toBeInTheDocument();
    await user.click(check);
    expect(await screen.findByText(/Nenhum aviso novo/)).toBeInTheDocument();
  });

  it("muda o limite e desliga os alertas de alguém", async () => {
    const user = open();
    const limit = await screen.findByLabelText("Avisar quando a nota ficar abaixo de");
    await user.clear(limit);
    await user.type(limit, "5.5");
    await user.click(screen.getByRole("button", { name: "Salvar" }));
    expect(await screen.findByText(/Limite salvo/)).toBeInTheDocument();

    const caio = screen.getByRole("switch", { name: /Caio Reis/ });
    await user.click(caio);
    expect(await screen.findByRole("switch", { name: /Caio Reis/, checked: false })).toHaveFocus();
    expect(sent).toEqual([{ limit: 5.5 }, ["caio", false]]);
  });

  it("diz quando o robô está atrasado e quando o site não envia e-mails", async () => {
    office = { ...office, late: true, checkedAt: null, emailed: false, risky: [] };
    open();
    const card = (await screen.findByText("O robô está atrasado")).closest("section")!;
    expect(within(card).getByText(/ainda não veio nenhuma vez/)).toBeInTheDocument();
    expect(screen.getByText(/ainda não envia e-mails/)).toBeInTheDocument();
    expect(screen.getByText(/Nenhuma noite em risco/)).toBeInTheDocument();
  });

  it("um guia volta para o início dele", async () => {
    open({ ...MARINA, role: "guide" });
    expect(await screen.findByRole("heading", { name: "Início da conta" })).toBeInTheDocument();
  });
});
