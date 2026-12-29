import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse, delay } from "msw";
import { createRoutesStub } from "react-router";
import AgencyLayout from "../../layouts/AgencyLayout";
import { renderWithProviders } from "../../test/render";
import { API, server } from "../../test/server";
import Home from ".";

// As cenas usam a placa de vídeo, que não existe no navegador simulado
vi.mock("../../scenes/sky", () => ({ startSky: () => () => {} }));
vi.mock("../../scenes/telescope", () => ({ startTelescope: () => () => {} }));

// Com "menos movimento", tudo aparece no lugar, sem esperar animação
beforeEach(() => {
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
});

const TOURS = [
  { slug: "observacao", name: "Observação guiada", summary: "Céu.", priceCents: 19990 },
  { slug: "astrofoto", name: "Astrofotografia", summary: "Fotos.", priceCents: 32000 },
];
const NIGHTS = [
  {
    id: "1",
    date: "2026-12-26",
    startsAt: "2026-12-26T22:30:00.000Z",
    guide: { name: "Caio Reis" },
    tour: { slug: "observacao", name: "Observação guiada" },
  },
];

// A nota da noite pedida. Sem data, é a de hoje (24/12)
function skyScore({ request }: { request: Request }) {
  const date = new URL(request.url).searchParams.get("date") ?? "2026-12-24";
  const best = date === "2026-12-26";
  return HttpResponse.json({
    date,
    score: best ? 8.5 : 4.2,
    level: best ? "good" : "fair",
    cloudCover: 30,
    moonIllumination: 98,
    darkStart: `${date}T22:58:00.000Z`,
  });
}

function backend({ sky = skyScore as Parameters<typeof http.get>[1] } = {}) {
  server.use(
    http.get(`${API}/v1/sky-score`, sky),
    http.get(`${API}/v1/tours`, () => HttpResponse.json({ data: TOURS })),
    http.get(`${API}/v1/nights`, () => HttpResponse.json({ data: NIGHTS })),
  );
}

function openHome() {
  const Site = createRoutesStub([
    { Component: AgencyLayout, children: [{ path: "/", Component: Home }] },
  ]);
  renderWithProviders(<Site initialEntries={["/"]} />);
}

const scoreTab = () => screen.findByRole("button", { name: /^Nota do céu de hoje/ });
const panel = () => screen.getByRole("region", { name: "Nota do céu" });

describe("Início: nota do céu", () => {
  it("mostra a nota de hoje e, no painel, deixa escolher outra noite", async () => {
    backend();
    openHome();

    await userEvent.click(
      await screen.findByRole("button", { name: "Nota do céu de hoje: 4,2 de 10" }),
    );
    expect(panel()).toHaveTextContent("Dá para ver as estrelas mais fortes");
    expect(panel()).toHaveTextContent("98% iluminada · escurece às 19:58");

    await userEvent.click(await within(panel()).findByRole("button", { name: "Sáb, nota 8,5" }));
    expect(panel()).toHaveTextContent("Céu de 26/12");
    expect(panel()).toHaveTextContent("Noite linda para ver estrelas");
  });

  it("enquanto o servidor acorda, explica a espera", async () => {
    backend({ sky: () => delay("infinite") });
    openHome();

    await userEvent.click(await scoreTab());
    expect(panel()).toHaveTextContent("pode levar até 1 minuto");
  });

  it("se a leitura falha, avisa e deixa tentar de novo", async () => {
    backend({
      sky: () =>
        new HttpResponse(null, { status: 503, headers: { "X-Request-Id": "a1b2c3d4e5f6" } }),
    });
    openHome();

    await userEvent.click(await scoreTab());
    const retry = await within(panel()).findByRole("button", { name: "Tentar de novo" });
    expect(panel()).toHaveTextContent("Código do erro: a1b2c3d4e5f6");
    backend();
    await userEvent.click(retry);
    await waitFor(() => expect(panel()).toHaveTextContent("4,2de 10"));
  });

  it("noite sem escuro não ganha nota: mostra o motivo", async () => {
    const reason = "Nesta noite o céu não escurece.";
    backend({ sky: () => HttpResponse.json({ date: "2026-12-24", score: null, reason }) });
    openHome();

    await userEvent.click(
      await screen.findByRole("button", { name: "Nota do céu de hoje: sem nota" }),
    );
    expect(panel()).toHaveTextContent(reason);
  });

  it("Esc fecha o painel e devolve o foco ao botão", async () => {
    backend();
    openHome();
    const tab = await scoreTab();

    await userEvent.click(tab);
    await userEvent.keyboard("{Escape}");
    expect(tab).toHaveAttribute("aria-expanded", "false");
    expect(tab).toHaveFocus();
  });
});

describe("Início: passeios", () => {
  it("o preço e o nome vêm do servidor", async () => {
    backend();
    openHome();

    const heading = await screen.findByRole("heading", { name: "Observação guiada" });
    const tour = heading.closest("article")!;
    expect(tour).toHaveTextContent(/R\$\s199,90/);
    await waitFor(() => expect(tour).toHaveTextContent("Nota do céu hoje4,2"));
  });

  it("sem servidor, os passeios continuam na página, sem inventar preço", async () => {
    server.use(http.get(`${API}/v1/*`, () => HttpResponse.error()));
    openHome();

    const heading = await screen.findByRole("heading", { name: "Observação guiada no cerrado" });
    const tour = heading.closest("article")!;
    await waitFor(() => expect(tour).toHaveTextContent("Por pessoaConsulte"));
    expect(tour).toHaveTextContent("Sem previsão");
  });
});

describe("Início: primeiro banner", () => {
  it("o botão leva direto aos passeios, e a vírgula fica junto da palavra", async () => {
    backend();
    openHome();

    expect(await screen.findByRole("link", { name: "Conheça nossos passeios" })).toHaveAttribute(
      "href",
      "/passeios",
    );
    const title = screen.getByRole("heading", { level: 1 });
    expect(title).toHaveTextContent("Passeios para ver estrelas, na noite certa");
    expect(within(title).getByText("estrelas").closest(".whitespace-nowrap")).toHaveTextContent(
      "estrelas,",
    );
  });
});

describe("Início: guias e galeria", () => {
  it("abre um guia por vez, só no clique, com a próxima saída que está no banco", async () => {
    backend();
    openHome();
    const caio = await screen.findByRole("button", { name: /Caio Reis/ });
    const bia = screen.getByRole("button", { name: /Bia Santos/ });

    await userEvent.hover(caio);
    caio.focus();
    expect(caio).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(caio);
    expect(caio).toHaveAttribute("aria-expanded", "true");
    expect(await screen.findByText("26/12, às 19:30")).toBeInTheDocument();

    await userEvent.click(bia);
    expect(bia).toHaveAttribute("aria-expanded", "true");
    expect(caio).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(bia);
    expect(bia).toHaveAttribute("aria-expanded", "false");
  });

  it("a seta para trás, na primeira foto, vai para a última", async () => {
    backend();
    openHome();

    await userEvent.click(await screen.findByRole("button", { name: "Foto anterior" }));
    const thumbs = screen.getAllByRole("button", { name: /^Ver foto:/ });
    expect(thumbs.at(-1)).toHaveAttribute("aria-pressed", "true");
  });
});
