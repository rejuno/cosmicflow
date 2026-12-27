import { describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import type { NightSky, Watches } from "../../services/types";
import { renderWithProviders } from "../../test/render";
import { server } from "../../test/server";
import WatchSky from "./WatchSky";

const NIGHT = { id: "n1", date: "2027-01-15" };
const POOR: NightSky = { status: "available", score: 2.1, level: "poor" };
const ASK = /Avisar se melhorar: céu de sexta-feira, 15 de janeiro/;
const STOP = /Não avisar mais/;

function open({ role = "customer", sky = POOR, emailed = false } = {}) {
  localStorage.clear();
  const calls: string[] = [];
  const answer = (on: boolean): Watches => ({
    emailed,
    data: on
      ? [
          {
            ...NIGHT,
            startsAt: "2027-01-15T23:30:00.000Z",
            sky: POOR,
            tour: { slug: "observacao", name: "Observação guiada" },
          },
        ]
      : [],
  });
  if (role) localStorage.setItem("trilha:entrou", "1");
  server.use(
    http.get("*/v1/me", () =>
      HttpResponse.json({ user: { id: "ana", name: "Ana", email: "ana@exemplo.com", role } }),
    ),
    http.get("*/v1/watches", () => HttpResponse.json(answer(false))),
    http.put("*/v1/watches/:id", ({ params }) => {
      calls.push(`pedir ${params.id}`);
      return HttpResponse.json(answer(true));
    }),
    http.delete("*/v1/watches/:id", ({ params }) => {
      calls.push(`parar ${params.id}`);
      return HttpResponse.json(answer(false));
    }),
  );
  const Site = createRoutesStub([
    { path: "/", Component: () => <WatchSky night={NIGHT} sky={sky} signIn="/entrar?noite=1" /> },
  ]);
  renderWithProviders(<Site />);
  return { calls, user: userEvent.setup() };
}

describe("Avisar se o céu melhorar", () => {
  it("pede, mostra onde o aviso chega e desiste, sem perder o foco", async () => {
    const { calls, user } = open();
    await user.click(await screen.findByRole("button", { name: ASK }));
    const stop = await screen.findByRole("button", { name: STOP });
    expect(stop).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("o aviso chega em Mensagens");
    await user.click(stop);
    expect(await screen.findByRole("button", { name: ASK })).toHaveFocus();
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(calls).toEqual(["pedir n1", "parar n1"]);
  });

  it("com e-mail de verdade, diz para qual endereço vai", async () => {
    const { user } = open({ emailed: true });
    await user.click(await screen.findByRole("button", { name: ASK }));
    expect(await screen.findByText("ana@exemplo.com")).toBeInTheDocument();
  });

  it("se o céu já melhorou, mostra a resposta do servidor", async () => {
    const { user } = open();
    server.use(
      http.put("*/v1/watches/:id", () =>
        HttpResponse.json({ error: "O céu dessa noite já está melhor" }, { status: 409 }),
      ),
    );
    await user.click(await screen.findByRole("button", { name: ASK }));
    expect(await screen.findByRole("alert")).toHaveTextContent("já está melhor");
  });

  it("quem não entrou vai entrar, e volta para a mesma noite", () => {
    open({ role: "" });
    expect(screen.getByRole("link", { name: "Entre na sua conta" })).toHaveAttribute(
      "href",
      "/entrar?noite=1",
    );
  });

  it("não aparece com céu melhor, nem para a equipe", async () => {
    open({ sky: { status: "available", score: 4, level: "fair" } });
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("a equipe não vê o pedido", async () => {
    open({ role: "owner" });
    await waitFor(() => expect(screen.queryByRole("link")).not.toBeInTheDocument());
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
