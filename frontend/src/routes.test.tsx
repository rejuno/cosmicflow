import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { renderWithProviders } from "./test/render";
import RootLayout from "./layouts/RootLayout";
import NotFound from "./pages/NotFound";
import routes from "./routes";

beforeEach(() => {
  vi.spyOn(navigator, "language", "get").mockReturnValue("pt-BR");
});

// Abre a 404 dentro da moldura, num roteador "de memória" (sem navegador de verdade)
function visitar(endereco: string) {
  const Site = createRoutesStub([
    { Component: RootLayout, children: [{ path: "*", Component: NotFound }] },
  ]);
  renderWithProviders(<Site initialEntries={[endereco]} />);
}

describe("Rotas", () => {
  // O mapa de verdade só aponta arquivos. Aqui conferimos que ele monta o que o teste abre
  it("cada página fica dentro da moldura da sua parte do site", () => {
    expect(routes).toMatchObject([
      {
        file: "layouts/RootLayout.tsx",
        children: [
          { index: true, file: "Dashboard.tsx" },
          { path: "*", file: "pages/NotFound/index.tsx" },
        ],
      },
      {
        file: "layouts/AgencyLayout.tsx",
        children: [
          { path: "trilha-celeste", file: "pages/Home/index.tsx" },
          { path: "trilha-celeste/en", file: "pages/Home/index.tsx" },
          { path: "trilha-celeste/passeios", file: "pages/Tours/index.tsx" },
          { path: "trilha-celeste/en/tours", file: "pages/Tours/index.tsx" },
          { path: "trilha-celeste/passeios/:slug", file: "pages/TourDetails/index.tsx" },
          { path: "trilha-celeste/en/tours/:slug", file: "pages/TourDetails/index.tsx" },
          { path: "trilha-celeste/explorar", file: "pages/Explore/index.tsx" },
          { path: "trilha-celeste/en/explore", file: "pages/Explore/index.tsx" },
          { path: "trilha-celeste/sobre", file: "pages/About/index.tsx" },
          { path: "trilha-celeste/en/about", file: "pages/About/index.tsx" },
          { path: "trilha-celeste/privacidade", file: "pages/Privacy/index.tsx" },
          { path: "trilha-celeste/en/privacy", file: "pages/Privacy/index.tsx" },
          { path: "trilha-celeste/reservar", file: "pages/Reserve/index.tsx" },
          { path: "trilha-celeste/comprovante", file: "pages/Receipt/index.tsx" },
        ],
      },
      {
        file: "layouts/AccountLayout.tsx",
        children: [
          { path: "trilha-celeste/conta", file: "pages/Account/index.tsx" },
          { path: "trilha-celeste/conta/viagens", file: "pages/Account/Trips.tsx" },
          { path: "trilha-celeste/conta/viagem", file: "pages/Account/Trip.tsx" },
          { path: "trilha-celeste/conta/mensagens", file: "pages/Account/Messages.tsx" },
          { path: "trilha-celeste/conta/agenda", file: "pages/Office/Agenda.tsx" },
          { path: "trilha-celeste/conta/noite", file: "pages/Office/Night.tsx" },
          { path: "trilha-celeste/conta/reservas", file: "pages/Office/Bookings.tsx" },
          { path: "trilha-celeste/conta/clientes", file: "pages/Office/Customers.tsx" },
          { path: "trilha-celeste/conta/cliente", file: "pages/Office/Customer.tsx" },
          { path: "trilha-celeste/conta/financeiro", file: "pages/Office/Finance.tsx" },
          { path: "trilha-celeste/conta/passeios", file: "pages/Office/Tours.tsx" },
          { path: "trilha-celeste/conta/equipe", file: "pages/Office/Team.tsx" },
          { path: "trilha-celeste/conta/ceu", file: "pages/Office/Sky.tsx" },
          { path: "trilha-celeste/conta/atividades", file: "pages/Office/Activities.tsx" },
          { path: "trilha-celeste/conta/noites-feitas", file: "pages/Guide/NightsDone.tsx" },
          { path: "trilha-celeste/conta/folgas", file: "pages/Guide/DaysOff.tsx" },
          { path: "trilha-celeste/conta/dados", file: "pages/Account/Details.tsx" },
        ],
      },
      {
        file: "layouts/AccessLayout.tsx",
        children: [
          { path: "trilha-celeste/entrar", file: "pages/SignIn/index.tsx" },
          { path: "trilha-celeste/criar-conta", file: "pages/SignUp/index.tsx" },
          { path: "trilha-celeste/esqueci-a-senha", file: "pages/ForgotPassword/index.tsx" },
          { path: "trilha-celeste/nova-senha", file: "pages/NewPassword/index.tsx" },
          { path: "trilha-celeste/confirmar-email", file: "pages/ConfirmEmail/index.tsx" },
          { path: "trilha-celeste/remarcar", file: "pages/Reschedule/index.tsx" },
        ],
      },
    ]);
  });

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
