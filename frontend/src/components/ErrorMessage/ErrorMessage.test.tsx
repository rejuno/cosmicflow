import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import ErrorMessage from "./ErrorMessage";

// O componente escolhe o idioma pelo navegador. Aqui "fingimos" um navegador em português.
beforeEach(() => {
  vi.spyOn(navigator, "language", "get").mockReturnValue("pt-BR");
});

describe("ErrorMessage", () => {
  it("mostra a mensagem padrão no idioma do navegador", () => {
    render(<ErrorMessage />);

    expect(screen.getByText("Não conseguimos carregar agora.")).toBeInTheDocument();
  });

  it("não mostra o botão quando não há onRetry", () => {
    render(<ErrorMessage />);

    // queryBy... devolve null em vez de dar erro: serve para conferir que algo NÃO existe
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("mostra 'Tentar de novo' e chama onRetry ao clicar", async () => {
    const onRetry = vi.fn(); // dublê: uma função que só anota quantas vezes foi chamada
    render(<ErrorMessage onRetry={onRetry} />);

    // Procura o botão como uma pessoa procuraria: pelo texto que aparece nele
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("usa a mensagem personalizada quando recebe message", () => {
    render(<ErrorMessage message="Localização negada" />);

    expect(screen.getByText("Localização negada")).toBeInTheDocument();
    expect(screen.queryByText("Não conseguimos carregar agora.")).not.toBeInTheDocument();
  });

  it("avisa leitores de tela (role='alert')", () => {
    render(<ErrorMessage />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
  });
});
