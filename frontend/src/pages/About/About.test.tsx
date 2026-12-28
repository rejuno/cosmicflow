import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import Header from "../../components/agency/Header";
import { renderWithProviders } from "../../test/render";
import { API, server } from "../../test/server";
import About from ".";

const NIGHTS = [
  { id: "a", date: "2027-01-02", seats: 10, freeSeats: 4 },
  { id: "b", date: "2027-01-03", seats: 10, freeSeats: 9 },
].map((night) => ({
  ...night,
  startsAt: `${night.date}T23:30:00.000Z`,
  guide: { name: "Caio Reis" },
  tour: { slug: "observacao", name: "Observação guiada", priceCents: 18000 },
  sky: { status: "too_early" },
}));

beforeEach(() => {
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  server.use(
    http.get(`${API}/v1/me`, () => new HttpResponse(null, { status: 401 })),
    http.get(`${API}/v1/nights`, () => HttpResponse.json({ data: NIGHTS })),
  );
});

function open(address = "/trilha-celeste/sobre") {
  const Page = () => (
    <>
      <Header />
      <About />
    </>
  );
  const Site = createRoutesStub([{ path: "*", Component: Page }]);
  renderWithProviders(<Site initialEntries={[address]} />);
}
const numberOf = (label: string) => screen.getByText(label).closest("div");

describe("Sobre a agência", () => {
  it("os números saem da agenda: noites abertas e pessoas com vaga", async () => {
    open();
    expect(await screen.findByText("noites abertas para reserva")).toBeInTheDocument();
    expect(numberOf("noites abertas para reserva")).toHaveTextContent("2");
    expect(numberOf("pessoas com vaga garantida")).toHaveTextContent("7");
  });

  it("abre o perfil do guia", async () => {
    open();
    await userEvent.click(
      screen.getByRole("button", { name: "Ver perfil completo: Marina Lopes" }),
    );
    expect(screen.getByRole("dialog", { name: "Marina Lopes" })).toBeInTheDocument();
  });

  it("diz que a agência é fictícia", () => {
    open();
    expect(screen.getByText(/é uma agência fictícia, e este e-mail/)).toBeInTheDocument();
  });

  it("o botão EN leva à mesma página em inglês, e os links de lá ficam em inglês", async () => {
    open();
    const switcher = screen.getByRole("navigation", { name: "Idioma" });
    await userEvent.click(within(switcher).getByRole("link", { name: /^EN/ }));
    expect(
      await screen.findByRole("heading", { level: 1, name: /We take you to see/ }),
    ).toBeInTheDocument();
    const menu = screen.getByRole("navigation", { name: "Main" });
    expect(within(menu).getByRole("link", { name: "Tours" })).toHaveAttribute(
      "href",
      "/trilha-celeste/en/tours",
    );
    expect(screen.getByRole("navigation", { name: "Language" })).toBeInTheDocument();
  });
});
