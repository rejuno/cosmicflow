import { beforeEach, describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import AccessLayout from "../../layouts/AccessLayout";
import AccountLayout from "../../layouts/AccountLayout";
import { renderWithProviders } from "../../test/render";
import { server } from "../../test/server";
import Details from "../Account/Details";
import ConfirmEmail from "../ConfirmEmail";
import ForgotPassword from "../ForgotPassword";
import SignIn from "../SignIn";
import NewPassword from ".";

const ANA = {
  id: "1",
  name: "Ana Lima",
  email: "ana@exemplo.com",
  role: "customer",
  emailConfirmed: false,
  twoFactor: false,
  demoUntil: null as string | null,
};
const SITE = "/trilha-celeste";
const CODE = "a".repeat(32);

beforeEach(() => localStorage.clear());

function open(address: string, me?: typeof ANA) {
  if (me) {
    localStorage.setItem("trilha:entrou", "1");
    server.use(http.get("*/v1/me", () => HttpResponse.json({ user: me })));
  }
  const Site = createRoutesStub([
    {
      Component: AccessLayout,
      children: [
        { path: `${SITE}/entrar`, Component: SignIn },
        { path: `${SITE}/esqueci-a-senha`, Component: ForgotPassword },
        { path: `${SITE}/nova-senha`, Component: NewPassword },
        { path: `${SITE}/confirmar-email`, Component: ConfirmEmail },
      ],
    },
    { Component: AccountLayout, children: [{ path: `${SITE}/conta/dados`, Component: Details }] },
  ]);
  renderWithProviders(<Site initialEntries={[SITE + address]} />);
  return userEvent.setup();
}
const answer = (path: string, body: object | null, status = 200) =>
  server.use(
    http.post(`*/v1/${path}`, () =>
      body ? HttpResponse.json(body, { status }) : new HttpResponse(null, { status: 204 }),
    ),
  );

describe("esqueci minha senha", () => {
  it("do Entrar até o aviso de que o link está a caminho", async () => {
    answer("auth/forgot-password", { canSend: true }, 202);
    const user = open("/entrar");
    await user.click(screen.getByRole("link", { name: "Esqueci minha senha" }));
    await user.type(screen.getByLabelText("E-mail"), "ana@exemplo.com{Enter}");
    expect(await screen.findByText(/tiver uma conta/)).toHaveTextContent("Se ana@exemplo.com");
  });

  it("onde o envio não está ligado, diz a verdade e oferece a demonstração", async () => {
    answer("auth/forgot-password", { canSend: false }, 202);
    const user = open("/esqueci-a-senha");
    await user.type(screen.getByLabelText("E-mail"), "ana@exemplo.com{Enter}");
    expect(
      await screen.findByRole("heading", { name: "Ainda não enviamos e-mails" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cliente" })).toBeInTheDocument();
  });
});

describe("criar outra senha", () => {
  it("confere as duas senhas, troca e volta para Entrar", async () => {
    let sent: unknown;
    server.use(
      http.post("*/v1/auth/reset-password", async ({ request }) => {
        sent = await request.json();
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = open(`/nova-senha#codigo=${CODE}`);
    await user.type(await screen.findByLabelText("Senha nova"), "cometa4567");
    await user.type(screen.getByLabelText("Repita a senha"), "outra4567{Enter}");
    expect(screen.getByText("As duas senhas precisam ser iguais.")).toBeInTheDocument();
    expect(sent).toBeUndefined();

    await user.clear(screen.getByLabelText("Repita a senha"));
    await user.type(screen.getByLabelText("Repita a senha"), "cometa4567{Enter}");
    expect(await screen.findByText("Senha trocada. Entre com a nova.")).toBeInTheDocument();
    expect(sent).toEqual({ code: CODE, password: "cometa4567" });
  });

  it("link vencido ou sem código: explica e deixa pedir outro", async () => {
    answer("auth/reset-password", { error: "Este link já foi usado" }, 400);
    const user = open(`/nova-senha#codigo=${CODE}`);
    await user.type(await screen.findByLabelText("Senha nova"), "cometa4567");
    await user.type(screen.getByLabelText("Repita a senha"), "cometa4567{Enter}");
    expect(await screen.findByRole("link", { name: "Pedir outro link" })).toHaveAttribute(
      "href",
      `${SITE}/esqueci-a-senha`,
    );
  });
});

describe("confirmar o e-mail", () => {
  it("funciona também para quem já entrou, e só depois do clique", async () => {
    answer("auth/confirm-email", null);
    const user = open(`/confirmar-email#codigo=${CODE}`, ANA);
    await user.click(await screen.findByRole("button", { name: "Confirmar meu e-mail" }));
    expect(await screen.findByText("E-mail confirmado")).toBeInTheDocument();
  });

  it("sem o código, não oferece o botão", async () => {
    open("/confirmar-email");
    expect(await screen.findByText("Este link não vale mais")).toBeInTheDocument();
  });

  it("em Conta, dá para pedir outro link", async () => {
    answer("me/confirmation", { canSend: true }, 202);
    const user = open("/conta/dados", ANA);
    await user.click(await screen.findByRole("button", { name: "Enviar o link" }));
    expect(await screen.findByText(/Enviamos para ana@exemplo.com/)).toBeInTheDocument();
  });

  it("na demonstração, a pessoa é inventada e não confirma nada", async () => {
    open("/conta/dados", { ...ANA, demoUntil: "2099-01-01T12:00:00.000Z" });
    expect(await screen.findByRole("heading", { name: "Meus dados" })).toBeInTheDocument();
    expect(screen.queryByText("Confirme o seu e-mail")).not.toBeInTheDocument();
  });
});

describe("aceitar o convite da equipe", () => {
  it("cria a primeira senha e leva ao Entrar", async () => {
    answer("auth/reset-password", null);
    const user = open(`/nova-senha#convite&codigo=${CODE}`);
    expect(
      await screen.findByRole("heading", { name: "Boas-vindas à equipe" }),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText("Senha"), "estrela123");
    await user.type(screen.getByLabelText("Repita a senha"), "estrela123");
    await user.click(screen.getByRole("button", { name: "Criar a senha" }));
    expect(await screen.findByText(/Senha criada/)).toBeInTheDocument();
  });

  it("um convite vencido não oferece um link de trocar a senha", async () => {
    open("/nova-senha#convite");
    expect(await screen.findByText(/peça outro convite à agência/)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Pedir outro link" })).not.toBeInTheDocument();
  });
});
