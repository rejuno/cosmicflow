import { beforeEach, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import AccountLayout from "../../layouts/AccountLayout";
import { renderWithProviders } from "../../test/render";
import { server } from "../../test/server";
import Details from "./Details";

const ANA = {
  id: "ana",
  name: "Ana Lima",
  email: "ana@exemplo.com",
  role: "customer",
  twoFactor: false,
  emailConfirmed: true,
  demoUntil: null as string | null,
};
const PROFILE = {
  name: "Ana Lima",
  email: "ana@exemplo.com",
  phone: "(61) 99999-0000",
  birthDate: "1990-05-10",
  city: "Brasília",
  emergencyContactName: "Rui Lima",
  emergencyContactPhone: "(61) 98888-0000",
  notifyByEmail: true,
  notifyByWhatsapp: false,
};

let sent: unknown;
beforeEach(() => {
  sent = undefined;
  localStorage.clear();
  server.use(
    http.get("*/v1/me/profile", () => HttpResponse.json(PROFILE)),
    http.put("*/v1/me/profile", async ({ request }) => {
      sent = await request.json();
      return HttpResponse.json({ ...PROFILE, ...(sent as object) });
    }),
  );
});

function open(changes: Partial<typeof ANA> = {}) {
  server.use(http.get("*/v1/me", () => HttpResponse.json({ user: { ...ANA, ...changes } })));
  const Site = createRoutesStub([
    { Component: AccountLayout, children: [{ path: "/", Component: Details }] },
  ]);
  renderWithProviders(<Site />);
  return userEvent.setup();
}

it("corrige os dados, e o que ficou em branco é retirado", async () => {
  const user = open();
  const city = await screen.findByLabelText(/Cidade/);
  expect(screen.getByLabelText("WhatsApp", { selector: "[type=tel]" })).toHaveValue(PROFILE.phone);
  await user.clear(city);
  await user.clear(screen.getByLabelText(/^Contato de emergência/));
  await user.clear(screen.getByLabelText(/Telefone do contato/));
  await user.click(screen.getByRole("switch", { name: "WhatsApp" }));
  await user.click(screen.getByRole("button", { name: "Salvar" }));

  expect(await screen.findByText("Pronto, seus dados foram salvos.")).toBeInTheDocument();
  expect(sent).toMatchObject({
    name: "Ana Lima",
    city: null,
    emergencyContactName: null,
    emergencyContactPhone: null,
    notifyByWhatsapp: true,
  });
  await user.type(city, "G");
  expect(screen.queryByText(/foram salvos/)).not.toBeInTheDocument();
});

it("mostra no campo o erro que o servidor achou", async () => {
  server.use(
    http.put("*/v1/me/profile", () =>
      HttpResponse.json(
        { error: "x", details: { name: "Escreva nome e sobrenome" } },
        { status: 400 },
      ),
    ),
  );
  const user = open();
  await user.click(await screen.findByRole("button", { name: "Salvar" }));
  expect(await screen.findByText("Escreva nome e sobrenome")).toBeInTheDocument();
  expect(screen.getByLabelText("Nome completo")).toBeInvalid();
});

it("apagar pede a senha, avisa que não tem volta e se despede", async () => {
  server.use(
    http.post(
      "*/v1/me/erase",
      () =>
        HttpResponse.json({ error: "x", details: { password: "Não confere" } }, { status: 400 }),
      { once: true },
    ),
    http.post("*/v1/me/erase", () => new HttpResponse(null, { status: 204 })),
  );
  const user = open();
  await user.click(await screen.findByRole("button", { name: "Apagar minha conta" }));
  expect(screen.getByText("Isto não tem volta.")).toBeInTheDocument();
  const password = screen.getByLabelText(/Sua senha/);
  await user.type(password, "errada{Enter}");
  expect(await screen.findByText("Não confere")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Apagar para sempre" }));
  expect(await screen.findByRole("heading", { name: "Sua conta foi apagada" })).toBeInTheDocument();
});

it("com uma viagem marcada, mostra o que fazer antes", async () => {
  server.use(
    http.post("*/v1/me/erase", () =>
      HttpResponse.json({ error: "Você tem uma viagem pela frente." }, { status: 409 }),
    ),
  );
  const user = open();
  await user.click(await screen.findByRole("button", { name: "Apagar minha conta" }));
  await user.type(screen.getByLabelText(/Sua senha/), "estrela123{Enter}");
  expect(await screen.findByRole("alert")).toHaveTextContent("Você tem uma viagem pela frente.");
});

it("na demonstração não há o que apagar, e o guia só baixa os dados dele", async () => {
  open({ demoUntil: "2027-01-10T12:00:00.000Z" });
  expect(await screen.findByText(/some sozinha em 24 horas/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /Apagar/ })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Baixar meus dados" })).toHaveAttribute(
    "href",
    "/v1/me/data",
  );
});
