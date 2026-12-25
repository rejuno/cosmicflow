import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import { renderWithProviders } from "../../test/render";
import { API, server } from "../../test/server";
import Tours from ".";

// Com "menos movimento", tudo aparece no lugar, sem esperar animação
beforeEach(() => {
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  Element.prototype.scrollIntoView = vi.fn(); // o navegador simulado não tem rolagem
});

const TOURS = [
  {
    slug: "observacao",
    name: "Observação guiada",
    summary: "Céu.",
    priceCents: 19990,
    place: { name: "Alto Paraíso de Goiás" },
  },
];

// Oito noites seguidas, de 25/12 a 1/1. A nota mais alta é a de 27/12
const NIGHTS = Array.from({ length: 8 }, (_, i) => {
  const date = new Date(Date.UTC(2026, 11, 25 + i)).toISOString().slice(0, 10);
  return {
    id: date,
    date,
    startsAt: `${date}T23:30:00.000Z`,
    seats: 6,
    freeSeats: i === 0 ? 1 : 6,
    guide: { name: "Caio Reis" },
    tour: { slug: "observacao", name: "Observação guiada", priceCents: 19990 },
    sky:
      i < 7
        ? { status: "available", score: i === 2 ? 8.4 : 5, level: i === 2 ? "good" : "fair" }
        : { status: "too_early" },
  };
});

function backend(nights: unknown[] = NIGHTS) {
  server.use(
    http.get(`${API}/v1/sky-score`, () =>
      HttpResponse.json({ date: "2026-12-24", score: 4.2, level: "fair" }),
    ),
    http.get(`${API}/v1/tours`, () => HttpResponse.json({ data: TOURS })),
    http.get(`${API}/v1/nights`, () => HttpResponse.json({ data: nights })),
  );
}

function openTours() {
  const Site = createRoutesStub([{ path: "/", Component: Tours }]);
  renderWithProviders(<Site />);
}

const agenda = () => screen.getByRole("region", { name: "Próximas saídas" });
const rows = () => within(agenda()).getAllByRole("listitem");
const bookings = () => within(agenda()).findAllByRole("link", { name: /^Reservar/ });

describe("Passeios: próximas saídas", () => {
  it("mostra data, hora, lugar, nota, preço e vagas que vêm do servidor", async () => {
    backend();
    openTours();
    await bookings();

    const [first, second] = rows();
    await waitFor(() => expect(first).toHaveTextContent("20h30, Alto Paraíso de Goiás"));
    expect(first).toHaveTextContent(/R\$\s199,90/);
    expect(first).toHaveTextContent("Última vaga");
    expect(second).toHaveTextContent("5,0 Céu médio");
    expect(second).toHaveTextContent("6 vagas");
  });

  it("mostra 6 por vez e leva o foco para a primeira que apareceu", async () => {
    backend();
    openTours();
    expect(await bookings()).toHaveLength(6);

    await userEvent.click(screen.getByRole("button", { name: "Ver mais 2" }));
    expect(rows()).toHaveLength(8);
    expect(rows()[7]).toHaveTextContent("Nota do céu 7 dias antes");
    await waitFor(() => expect(within(rows()[6]).getAllByRole("link")[0]).toHaveFocus());
  });

  it("ordena pelo melhor céu", async () => {
    backend();
    openTours();
    await bookings();

    await userEvent.click(screen.getByRole("button", { name: "Melhor céu" }));
    expect(rows()[0]).toHaveTextContent("8,4 Céu bom");
    expect(rows()[0]).toHaveTextContent("Melhor céu");
  });

  it("busca para o grupo, soma o preço e depois limpa", async () => {
    backend();
    openTours();
    await bookings();

    await userEvent.selectOptions(screen.getByLabelText("Quem vai"), "4 pessoas");
    await userEvent.click(screen.getByRole("button", { name: "Ver saídas" }));
    expect(agenda()).toHaveTextContent("7 saídas com vaga para 4 pessoas");
    expect(rows()[0]).toHaveTextContent(/R\$\s799,60/);

    await userEvent.click(screen.getByRole("button", { name: "Limpar busca" }));
    expect(agenda()).toHaveTextContent("8 saídas com vaga para 1 pessoa");
    expect(screen.getByLabelText("Quem vai")).toHaveValue("1");
  });

  it("busca sem resultado sugere outro caminho", async () => {
    backend();
    openTours();
    await bookings();

    await userEvent.selectOptions(screen.getByLabelText("Quem vai"), "8 pessoas");
    await userEvent.click(screen.getByRole("button", { name: "Ver saídas" }));
    expect(agenda()).toHaveTextContent("Nenhuma saída com esses filtros");
    expect(within(agenda()).getByRole("link", { name: "Falar com a agência" })).toBeInTheDocument();
  });
});

describe("Passeios: espera, vazio e erro", () => {
  it("enquanto o servidor acorda, explica a espera", () => {
    server.use(http.get(`${API}/v1/*`, () => delay("infinite")));
    openTours();
    expect(agenda()).toHaveTextContent("pode levar até 1 minuto");
  });

  it("sem noite marcada, diz isso, sem culpar os filtros", async () => {
    backend([]);
    openTours();
    await waitFor(() => expect(agenda()).toHaveTextContent("Nenhuma saída marcada agora"));
    expect(screen.queryByRole("button", { name: "Limpar busca" })).not.toBeInTheDocument();
  });

  it("se falha, avisa, deixa tentar de novo e não inventa preço", async () => {
    server.use(http.get(`${API}/v1/*`, () => HttpResponse.error()));
    openTours();
    const retry = await within(agenda()).findByRole("button", { name: "Tentar de novo" });
    const card = screen
      .getByRole("heading", { name: "Observação guiada no cerrado" })
      .closest("li");
    expect(card).toHaveTextContent("Consulte por pessoa");

    backend();
    await userEvent.click(retry);
    expect(await bookings()).toHaveLength(6);
  });
});

describe("Passeios: destinos", () => {
  it("a seta para trás, no primeiro lugar, vai para o último", async () => {
    backend();
    openTours();
    await userEvent.click(screen.getByRole("button", { name: "Destino anterior" }));
    expect(screen.getByRole("button", { name: "São Jorge" })).toHaveAttribute(
      "aria-current",
      "true",
    );
    expect(await screen.findByText("4,2")).toBeInTheDocument();
  });
});
