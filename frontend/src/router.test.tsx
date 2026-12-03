import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { renderWithProviders } from "./test/render";
import { routes } from "./router";

beforeEach(() => {
  vi.spyOn(navigator, "language", "get").mockReturnValue("pt-BR");
});

// Abre o site num endereço, usando o MAPA DE ROTAS REAL com um roteador "de memória"
// (finge a barra de endereço, sem navegador de verdade)
function visitar(endereco: string) {
  const router = createMemoryRouter(routes, { initialEntries: [endereco] });
  renderWithProviders(<RouterProvider router={router} />);
}

describe("Rotas", () => {
  it("endereço inexistente mostra a 404, dentro da moldura (com o cabeçalho)", async () => {
    visitar("/rota-que-nao-existe");

    expect(await screen.findByRole("heading", { name: "Perdido no espaço" })).toBeInTheDocument();
    // O cabeçalho continua lá: a 404 é uma página DENTRO do layout
    expect(screen.getByRole("link", { name: "Cosmic Flow, página inicial" })).toBeInTheDocument();
  });

  it("'Voltar ao início' leva para a página inicial", async () => {
    visitar("/rota-que-nao-existe");

    const voltar = await screen.findByRole("link", { name: "Voltar ao início" });
    expect(voltar).toHaveAttribute("href", "/");
  });
});
