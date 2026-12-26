import { expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import { answerOverview } from "../../test/agenda";
import { renderWithProviders } from "../../test/render";
import { server } from "../../test/server";
import AccountLayout from "../../layouts/AccountLayout";
import Details from "./Details";

const URI = "otpauth://totp/Trilha%20Celeste:marina?secret=ABCDEFGHIJ&issuer=Trilha%20Celeste";
const MARINA = {
  id: "1",
  name: "Marina Alves",
  email: "marina@exemplo.com",
  role: "owner",
  demoUntil: null,
};
const person = (twoFactor: boolean) => HttpResponse.json({ user: { ...MARINA, twoFactor } });

function open(twoFactor: boolean, role = "owner") {
  server.use(
    answerOverview(),
    http.get("*/v1/me", () => HttpResponse.json({ user: { ...MARINA, role, twoFactor } })),
  );
  const Site = createRoutesStub([
    { Component: AccountLayout, children: [{ path: "/", Component: Details }] },
  ]);
  renderWithProviders(<Site />);
  return userEvent.setup();
}

it("a dona ativa o código e vê os códigos reserva uma vez só", async () => {
  server.use(
    http.post("*/two-factor/setup", () =>
      HttpResponse.json({ uri: URI, backupCodes: ["aaaaa-11111", "bbbbb-22222"] }),
    ),
    http.post("*/two-factor/activate", () => person(true)),
  );
  const user = open(false);
  await user.type(await screen.findByLabelText("Sua senha"), "estrela123{Enter}");

  expect(await screen.findByRole("img", { name: /QR Code/ })).toBeInTheDocument();
  expect(screen.getByText("ABCD EFGH IJ")).toBeInTheDocument();
  expect(screen.queryByText("aaaaa-11111")).not.toBeInTheDocument();
  await user.type(screen.getByRole("textbox", { name: "Código do celular" }), "123456{Enter}");

  expect(await screen.findByText("aaaaa-11111")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Já guardei" }));
  expect(screen.queryByText("aaaaa-11111")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Trocar de celular" })).toBeInTheDocument();
});

it("trocar de celular: mostra o erro no campo certo e volta para o começo da ativação", async () => {
  server.use(
    http.post(
      "*/two-factor/remove",
      () => HttpResponse.json({ error: "x", details: { code: "Não confere" } }, { status: 400 }),
      { once: true },
    ),
    http.post("*/two-factor/remove", () => person(false)),
  );
  const user = open(true);
  await user.click(await screen.findByRole("button", { name: "Trocar de celular" }));
  await user.type(screen.getByLabelText("Sua senha"), "estrela123");
  const code = screen.getByLabelText("Código do celular ou reserva");
  await user.type(code, "000000{Enter}");
  await waitFor(() => expect(code).toHaveAccessibleDescription("Não confere"));

  await user.type(code, "{Enter}");
  expect(await screen.findByRole("button", { name: "Começar" })).toBeInTheDocument();
});

it("cliente não vê essa parte", async () => {
  open(false, "customer");
  await screen.findByRole("heading", { name: "Meus dados" });
  expect(screen.queryByRole("heading", { name: "Código do celular" })).not.toBeInTheDocument();
});
