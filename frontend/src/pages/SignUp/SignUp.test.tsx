import { beforeEach, describe, expect, it } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import AccessLayout from "../../layouts/AccessLayout";
import AccountLayout from "../../layouts/AccountLayout";
import { answerOverview } from "../../test/agenda";
import { renderWithProviders } from "../../test/render";
import { server } from "../../test/server";
import Account from "../Account";
import SignIn from "../SignIn";
import SignUp from ".";

const ANA = {
  id: "1",
  name: "Ana Lima",
  email: "ana@exemplo.com",
  role: "customer",
  twoFactor: false,
};
const URL = "*/v1/auth/sign-up";

beforeEach(() => localStorage.clear());

function open(address = "/trilha-celeste/criar-conta") {
  const Site = createRoutesStub([
    {
      Component: AccessLayout,
      children: [
        { path: "/trilha-celeste/criar-conta", Component: SignUp },
        { path: "/trilha-celeste/entrar", Component: SignIn },
      ],
    },
    { Component: AccountLayout, children: [{ path: "/trilha-celeste/conta", Component: Account }] },
    { path: "/trilha-celeste", Component: () => <h1>Início</h1> },
  ]);
  renderWithProviders(<Site initialEntries={[address]} />);
  return userEvent.setup();
}

const type = async (user: ReturnType<typeof userEvent.setup>, label: string, text: string) => {
  // "WhatsApp" também é o nome de um aviso, na última etapa: o campo vem antes
  const [field] = screen.getAllByLabelText(label);
  await user.clear(field);
  await user.type(field, text);
};
const next = (user: ReturnType<typeof userEvent.setup>) =>
  user.click(screen.getByRole("button", { name: "Continuar" }));

async function fillFirstSteps(user: ReturnType<typeof userEvent.setup>) {
  await type(user, "Nome completo", "Ana Lima");
  await type(user, "Data de nascimento", "1990-05-10");
  await type(user, "WhatsApp", "61999990000");
  await next(user);
  await type(user, "E-mail", "ana@exemplo.com");
  await type(user, "Crie uma senha", "estrela123");
  await type(user, "Repita a senha", "estrela123");
  await next(user);
}

describe("Criar conta", () => {
  it("mostra todos os erros da etapa juntos e leva ao primeiro campo", async () => {
    const user = open();
    await type(user, "Nome completo", "Ana");
    await next(user);

    expect(screen.getByText("Escreva nome e sobrenome.")).toBeInTheDocument();
    expect(screen.getByText("Informe sua data de nascimento.")).toBeInTheDocument();
    expect(screen.getByText("Escreva o WhatsApp com DDD.")).toBeInTheDocument();
    expect(screen.getByLabelText("Nome completo")).toHaveFocus();
    expect(screen.getByLabelText("Nome completo")).toHaveAccessibleDescription(
      "Escreva nome e sobrenome.",
    );
  });

  it("passa pelas três etapas, cria a conta e abre a página dela", async () => {
    let sent: unknown;
    server.use(
      http.post(URL, async ({ request }) => {
        sent = await request.json();
        return HttpResponse.json({ user: ANA }, { status: 201 });
      }),
      http.get("*/v1/me", () => HttpResponse.json({ user: ANA })),
    );
    const user = open();
    await fillFirstSteps(user);
    expect(screen.getByRole("heading", { name: "Para uma noite tranquila" })).toHaveFocus();
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Criar minha conta" }));

    expect(await screen.findByRole("heading", { name: "Olá, Ana" })).toBeInTheDocument();
    expect(sent).toEqual({
      name: "Ana Lima",
      birthDate: "1990-05-10",
      phone: "(61) 99999-0000",
      email: "ana@exemplo.com",
      password: "estrela123",
      notifyByEmail: true,
      notifyByWhatsapp: false,
      acceptedTerms: true,
    });
  });

  it("voltar não apaga o que a pessoa escreveu", async () => {
    const user = open();
    await fillFirstSteps(user);
    await user.click(screen.getByRole("button", { name: "Voltar" }));
    expect(screen.getByRole("textbox", { name: "E-mail" })).toHaveValue("ana@exemplo.com");
  });

  it("e-mail repetido: volta para a etapa do e-mail e mostra o erro nele", async () => {
    const text = "Esse e-mail já tem conta. Use Entrar";
    server.use(
      http.post(URL, () =>
        HttpResponse.json({ error: text, details: { email: text } }, { status: 409 }),
      ),
    );
    const user = open();
    await fillFirstSteps(user);
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Criar minha conta" }));

    await waitFor(() => expect(screen.getByRole("textbox", { name: "E-mail" })).toHaveFocus());
    expect(screen.getByRole("textbox", { name: "E-mail" })).toHaveAccessibleDescription(text);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});

describe("Entrar e sair", () => {
  const signIn = async (user: ReturnType<typeof userEvent.setup>) => {
    await type(user, "E-mail", "ana@exemplo.com");
    await type(user, "Senha", "estrela123");
    await user.click(screen.getByRole("button", { name: "Entrar" }));
  };

  it("entra, mostra a conta e sai", async () => {
    let signedOut = false;
    server.use(
      http.post("*/v1/auth/sign-in", () => HttpResponse.json({ user: ANA })),
      http.get("*/v1/me", () => HttpResponse.json({ user: ANA })),
      http.post("*/v1/auth/sign-out", () => {
        signedOut = true;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    const user = open("/trilha-celeste/entrar");
    await signIn(user);
    await user.click(await screen.findByRole("button", { name: "Sair" }));

    expect(await screen.findByRole("heading", { name: "Início" })).toBeInTheDocument();
    expect(signedOut).toBe(true);
    expect(localStorage.getItem("trilha:entrou")).toBeNull();
  });

  it("senha errada: mostra a mensagem do servidor", async () => {
    server.use(
      http.post("*/v1/auth/sign-in", () =>
        HttpResponse.json({ error: "E-mail ou senha não conferem" }, { status: 401 }),
      ),
    );
    const user = open("/trilha-celeste/entrar");
    await signIn(user);
    expect(await screen.findByRole("alert")).toHaveTextContent("E-mail ou senha não conferem");
  });

  it("servidor fora do ar: explica sem mostrar o erro técnico", async () => {
    server.use(http.post("*/v1/auth/sign-in", () => new HttpResponse("<html>", { status: 502 })));
    const user = open("/trilha-celeste/entrar");
    await signIn(user);
    expect(await screen.findByRole("alert")).toHaveTextContent(/não conseguimos falar/i);
    expect(screen.queryByText(/código do erro/i)).not.toBeInTheDocument();
  });

  it("erro no nosso servidor: mostra o código para achar o problema no registro", async () => {
    server.use(
      http.post("*/v1/auth/sign-in", () =>
        HttpResponse.json(
          { error: "Erro interno no servidor" },
          { status: 500, headers: { "X-Request-Id": "a1b2c3d4e5f6" } },
        ),
      ),
    );
    const user = open("/trilha-celeste/entrar");
    await signIn(user);
    expect(await screen.findByRole("alert")).toHaveTextContent("Código do erro: a1b2c3d4e5f6");
  });

  it("sem login, a página da conta leva para a tela de entrar", async () => {
    server.use(http.get("*/v1/me", () => HttpResponse.json({ error: "x" }, { status: 401 })));
    open("/trilha-celeste/conta");
    expect(await screen.findByRole("heading", { name: "Entre na sua conta" })).toBeInTheDocument();
  });

  it("quem nunca entrou não faz o site perguntar ao servidor", () => {
    let asked = false;
    server.use(
      http.get("*/v1/me", () => {
        asked = true;
        return HttpResponse.json({ user: ANA });
      }),
    );
    open("/trilha-celeste/entrar");
    expect(asked).toBe(false);
  });

  describe("com o código do celular", () => {
    const askForCode = async () => {
      server.use(http.post("*/v1/auth/sign-in", () => HttpResponse.json({ needsCode: true })));
      const user = open("/trilha-celeste/entrar");
      await signIn(user);
      return { user, field: await screen.findByLabelText("Código do celular") };
    };
    const answer = (status: number, body: object) =>
      server.use(
        http.post("*/v1/auth/two-factor/verify", () => HttpResponse.json(body, { status })),
      );

    it("pede o código depois da senha, e só então abre a conta", async () => {
      const { user, field } = await askForCode();
      expect(field).toHaveFocus();
      expect(localStorage.getItem("trilha:entrou")).toBeNull();

      answer(401, { error: "Não confere", details: { code: "Não confere" } });
      await user.type(field, "000000{Enter}");
      await waitFor(() => expect(field).toHaveAccessibleDescription("Não confere"));

      answer(200, { user: ANA });
      server.use(http.get("*/v1/me", () => HttpResponse.json({ user: ANA })));
      await user.clear(field);
      await user.type(field, "123456{Enter}");
      expect(await screen.findByRole("heading", { name: "Olá, Ana" })).toBeInTheDocument();
    });

    it("quando o tempo acaba, volta para a senha e explica", async () => {
      const { user, field } = await askForCode();
      answer(401, { error: "O tempo acabou" });
      await user.type(field, "123456{Enter}");
      expect(await screen.findByRole("alert")).toHaveTextContent("O tempo acabou");
      expect(screen.getByLabelText("Senha")).toBeInTheDocument();
    });
  });
});

describe("Demonstração", () => {
  it("entra com um clique, e troca de papel na própria conta", async () => {
    const asked: unknown[] = [];
    const demo = { ...ANA, demoUntil: "2026-12-26T15:00:00.000Z" };
    server.use(
      answerOverview(),
      http.get("*/v1/me", () => HttpResponse.json({ user: demo })),
      http.post("*/v1/auth/demo", async ({ request }) => {
        const { role } = (await request.json()) as { role: string };
        asked.push(role);
        const user = role === "owner" ? { ...demo, role, name: "Marina Lopes" } : demo;
        return HttpResponse.json({ user });
      }),
    );
    const user = open("/trilha-celeste/entrar");
    await user.click(screen.getByRole("button", { name: "Cliente" }));

    expect(await screen.findByRole("heading", { name: "Olá, Ana" })).toBeInTheDocument();
    expect(screen.getByText(/se apaga em 26\/12, às 12h/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cliente" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Dona" }));
    expect(await screen.findByRole("heading", { name: /^Bo[am] .+, Marina$/ })).toBeInTheDocument();
    // Na demonstração, a dona não precisa do código do celular
    expect(screen.queryByRole("heading", { name: "Código do celular" })).not.toBeInTheDocument();
    expect(asked).toEqual(["customer", "owner"]);
  });

  it("explica quando não dá para abrir mais uma", async () => {
    const error = "Há demonstrações demais abertas agora.";
    server.use(http.post("*/v1/auth/demo", () => HttpResponse.json({ error }, { status: 429 })));
    const user = open("/trilha-celeste/entrar");
    await user.click(screen.getByRole("button", { name: "Guia" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(error);
  });
});
