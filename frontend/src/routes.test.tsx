import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { renderWithProviders } from "./test/render";
import vercel from "../vercel.json";
import AgencyLayout from "./layouts/AgencyLayout";
import { agencyMeta, NOINDEX } from "./lib/meta";
import NotFound from "./pages/NotFound";
import routes from "./routes";

// Abre a 404 dentro da moldura, num roteador "de memória" (sem navegador de verdade)
function visit(address: string) {
  const Site = createRoutesStub([
    { Component: AgencyLayout, children: [{ path: "*", Component: NotFound }] },
  ]);
  renderWithProviders(<Site initialEntries={[address]} />);
}

describe("Rotas", () => {
  // O mapa de verdade só aponta arquivos. Aqui conferimos que ele monta o que o teste abre
  it("cada página fica dentro da moldura da sua parte do site", () => {
    expect(routes).toMatchObject([
      {
        file: "layouts/RootLayout.tsx",
        children: [{ path: "cosmicday", file: "Dashboard.tsx" }],
      },
      {
        file: "layouts/AgencyLayout.tsx",
        children: [
          { index: true, file: "pages/Home/index.tsx" },
          { path: "en", file: "pages/Home/index.tsx" },
          { path: "passeios", file: "pages/Tours/index.tsx" },
          { path: "en/tours", file: "pages/Tours/index.tsx" },
          { path: "passeios/:slug", file: "pages/TourDetails/index.tsx" },
          { path: "en/tours/:slug", file: "pages/TourDetails/index.tsx" },
          { path: "explorar", file: "pages/Explore/index.tsx" },
          { path: "en/explore", file: "pages/Explore/index.tsx" },
          { path: "sobre", file: "pages/About/index.tsx" },
          { path: "en/about", file: "pages/About/index.tsx" },
          { path: "privacidade", file: "pages/Privacy/index.tsx" },
          { path: "en/privacy", file: "pages/Privacy/index.tsx" },
          { path: "reservar", file: "pages/Reserve/index.tsx" },
          { path: "comprovante", file: "pages/Receipt/index.tsx" },
          { path: "*", file: "pages/NotFound/index.tsx" },
        ],
      },
      {
        file: "layouts/AccountLayout.tsx",
        children: [
          { path: "conta", file: "pages/Account/index.tsx" },
          { path: "conta/viagens", file: "pages/Account/Trips.tsx" },
          { path: "conta/viagem", file: "pages/Account/Trip.tsx" },
          { path: "conta/mensagens", file: "pages/Account/Messages.tsx" },
          { path: "conta/agenda", file: "pages/Office/Agenda.tsx" },
          { path: "conta/noite", file: "pages/Office/Night.tsx" },
          { path: "conta/reservas", file: "pages/Office/Bookings.tsx" },
          { path: "conta/clientes", file: "pages/Office/Customers.tsx" },
          { path: "conta/cliente", file: "pages/Office/Customer.tsx" },
          { path: "conta/financeiro", file: "pages/Office/Finance.tsx" },
          { path: "conta/passeios", file: "pages/Office/Tours.tsx" },
          { path: "conta/equipe", file: "pages/Office/Team.tsx" },
          { path: "conta/ceu", file: "pages/Office/Sky.tsx" },
          { path: "conta/atividades", file: "pages/Office/Activities.tsx" },
          { path: "conta/noites-feitas", file: "pages/Guide/NightsDone.tsx" },
          { path: "conta/folgas", file: "pages/Guide/DaysOff.tsx" },
          { path: "conta/dados", file: "pages/Account/Details.tsx" },
        ],
      },
      {
        file: "layouts/AccessLayout.tsx",
        children: [
          { path: "entrar", file: "pages/SignIn/index.tsx" },
          { path: "criar-conta", file: "pages/SignUp/index.tsx" },
          { path: "esqueci-a-senha", file: "pages/ForgotPassword/index.tsx" },
          { path: "nova-senha", file: "pages/NewPassword/index.tsx" },
          { path: "confirmar-email", file: "pages/ConfirmEmail/index.tsx" },
          { path: "remarcar", file: "pages/Reschedule/index.tsx" },
        ],
      },
    ]);
  });

  it("endereço inexistente mostra a 404, com o cabeçalho e a volta", async () => {
    visit("/rota-que-nao-existe");
    expect(await screen.findByRole("heading", { name: "Perdido no espaço" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voltar ao início" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("banner")).toBeInTheDocument();
  });

  it("dentro de /en, a 404 é em inglês", async () => {
    visit("/en/nothing-here");
    expect(await screen.findByRole("heading", { name: "Lost in space" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute("href", "/en");
  });

  it("só o site público aparece no Google", () => {
    const hidden = (pathname: string) =>
      agencyMeta({ title: "", description: "", image: "", pathname }).includes(NOINDEX);
    expect(["/", "/en", "/passeios", "/passeios/observacao", "/en/about"].map(hidden)).toEqual(
      Array(5).fill(false),
    );
    expect(["/entrar", "/conta", "/reservar", "/nada", "/en/nada"].map(hidden)).toEqual(
      Array(5).fill(true),
    );
  });

  it("os endereços antigos levam aos novos", () => {
    expect(vercel.redirects).toEqual([
      { source: "/trilha-celeste", destination: "/", permanent: true },
      { source: "/trilha-celeste/:path*", destination: "/:path*", permanent: true },
      // Com barra no fim, a Vercel trata como outro endereço
      { source: "/trilha-celeste/:path*/", destination: "/:path*", permanent: true },
    ]);
  });
});
