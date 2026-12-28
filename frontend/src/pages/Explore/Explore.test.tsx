import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import { renderWithProviders } from "../../test/render";
import { API, server } from "../../test/server";
import Explore from ".";

vi.mock("../../scenes/planet", () => ({ startPlanet: () => ({ show() {}, stop() {} }) }));
vi.mock("../../lib/format", async (original) => ({
  ...(await original<typeof import("../../lib/format")>()),
  todayInBrasilia: () => "2026-12-28",
}));

const asked: string[] = [];

beforeEach(() => {
  asked.length = 0;
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  Element.prototype.scrollIntoView = vi.fn();
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  server.use(
    http.get(`${API}/v1/me`, () => new HttpResponse(null, { status: 401 })),
    http.get(`${API}/v1/sky-score`, ({ request }) => {
      const date = new URL(request.url).searchParams.get("date") ?? "2026-12-28";
      const score = date === "2026-12-30" ? 8.4 : 5;
      return HttpResponse.json({
        date,
        score,
        level: score > 7 ? "good" : "fair",
        moonIllumination: 60,
        darkStart: `${date}T22:50:00.000Z`,
        reason: null,
      });
    }),
    http.get(`${API}/api/apod`, ({ request }) => {
      const { searchParams } = new URL(request.url);
      const date = searchParams.get("date") ?? "2026-12-27";
      asked.push(`${searchParams.get("lang")} ${date}`);
      return HttpResponse.json({
        date,
        title: `Foto de ${date}`,
        explanation: "Um céu bonito.",
        media_type: "image",
        url: "https://apod.nasa.gov/x.jpg",
      });
    }),
    http.get(`${API}/api/astronaut`, () =>
      HttpResponse.json({ name: "Mae Jemison", profile_image: null, image_credit_url: "" }),
    ),
  );
});

function open(address = "/trilha-celeste/explorar") {
  const Site = createRoutesStub([{ path: "*", Component: Explore }]);
  renderWithProviders(<Site initialEntries={[address]} />);
}
const region = (name: string) => screen.findByRole("region", { name });

describe("Explorar o céu", () => {
  it("os destaques de hoje juntam a melhor noite, a Lua, os planetas e a astronauta", async () => {
    open();
    const today = await region("Destaques de hoje");
    expect(await within(today).findByText("Melhor noite: quarta")).toBeInTheDocument();
    expect(await within(today).findByText("Mae Jemison")).toBeInTheDocument();
    expect(within(today).getByText("Júpiter no céu")).toBeInTheDocument();

    await userEvent.click(within(today).getByRole("button", { name: "Lua" }));
    expect(within(today).queryByText("Júpiter no céu")).not.toBeInTheDocument();
    expect(within(today).getByText(/^Lua nova em \d+ dias$/)).toBeInTheDocument();
  });

  it("a foto do dia volta a partir da mais nova da NASA, e a janela mostra o texto inteiro", async () => {
    open();
    const photo = await region("Foto do dia da NASA");
    await within(photo).findByRole("heading", { name: "Foto de 2026-12-27" });
    expect(within(photo).getByRole("button", { name: "Foto do dia seguinte" })).toBeDisabled();

    await userEvent.click(within(photo).getByRole("button", { name: "Foto do dia anterior" }));
    await within(photo).findByRole("heading", { name: "Foto de 2026-12-26" });
    await userEvent.click(within(photo).getByRole("button", { name: /Ver a foto/ }));
    const dialog = screen.getByRole("dialog", { name: "Foto de 2026-12-26" });
    expect(within(dialog).getByRole("link", { name: "Página original" })).toHaveAttribute(
      "href",
      "https://apod.nasa.gov/apod/ap261226.html",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("o calendário mostra a nota só das noites com previsão, e a foto só do que já passou", async () => {
    open();
    await userEvent.click(await screen.findByRole("button", { name: /^30 de dezembro/ }));
    expect(await screen.findByText(/Nota do céu em Alto Paraíso/)).toHaveTextContent("8,4");
    expect(screen.queryByRole("button", { name: /foto da NASA desse dia/ })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: /^10 de dezembro/ }));
    expect(screen.queryByText(/Nota do céu em Alto Paraíso/)).toBeNull();
    expect(screen.getByRole("button", { name: /foto da NASA desse dia/ })).toBeInTheDocument();
  });

  it("escolher um planeta no topo muda também o mapa", async () => {
    open();
    const choice = await screen.findByRole("group", { name: "Escolher o planeta" });
    await userEvent.click(await within(choice).findByRole("button", { name: "Saturno" }));
    const list = screen.getByRole("group", { name: "Planetas" });
    expect(within(list).getByRole("button", { name: /Saturno/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("em inglês, pede o texto original da NASA", async () => {
    open("/trilha-celeste/en/explore");
    expect(await region("NASA's photo of the day")).toBeInTheDocument();
    await screen.findByRole("heading", { name: "Foto de 2026-12-27" });
    expect(asked[0]).toBe("en 2026-12-27");
    expect(await screen.findByText("Best night: Wednesday")).toBeInTheDocument();
  });

  it("sem a foto, o resto da página continua", async () => {
    server.use(http.get(`${API}/api/apod`, () => new HttpResponse(null, { status: 503 })));
    open();
    const photo = await region("Foto do dia da NASA");
    expect(
      await within(photo).findByText(/Não conseguimos buscar a foto/, {}, { timeout: 5000 }),
    ).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "Mae Jemison" })).toBeInTheDocument();
  });
});
