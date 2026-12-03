import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { server, API } from "../../test/server";
import { renderWithProviders } from "../../test/render";
import DataComemorativa from ".";

// Um APOD falso, no formato que o nosso backend devolve
const APOD = {
  date: "2026-12-02",
  title: "O Curioso Caso de Abell 35",
  explanation: "Será uma nebulosa planetária? Uma onda de choque?",
  url: "https://exemplo.com/abell35.jpg",
  media_type: "image",
};

beforeEach(() => {
  vi.spyOn(navigator, "language", "get").mockReturnValue("pt-BR");
});

describe("DataComemorativa (card do APOD de hoje)", () => {
  it("mostra 'Carregando...' e depois o APOD", async () => {
    // O "backend" responde o APOD
    server.use(http.get(`${API}/api/apod`, () => HttpResponse.json(APOD)));

    renderWithProviders(<DataComemorativa />);

    // Logo de cara: carregando
    expect(screen.getByText("Carregando...")).toBeInTheDocument();
    // findBy... ESPERA a coisa aparecer (a resposta da rede leva um instante)
    expect(await screen.findByText(APOD.title)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Leia mais" })).toBeInTheDocument();
  });

  it("pede o APOD no idioma do navegador", async () => {
    let langPedido: string | null = null;
    server.use(
      http.get(`${API}/api/apod`, ({ request }) => {
        // Anota o que o front pediu, para conferir depois
        langPedido = new URL(request.url).searchParams.get("lang");
        return HttpResponse.json(APOD);
      }),
    );

    renderWithProviders(<DataComemorativa />);

    await screen.findByText(APOD.title);
    expect(langPedido).toBe("pt");
  });

  it("no erro 502 mostra a mensagem amigável, e 'Tentar de novo' busca outra vez", async () => {
    // 1ª cena: o backend está com problema
    server.use(
      http.get(`${API}/api/apod`, () =>
        HttpResponse.json({ error: "NASA fora do ar" }, { status: 502 }),
      ),
    );

    renderWithProviders(<DataComemorativa />);

    expect(await screen.findByText("Não conseguimos carregar agora.")).toBeInTheDocument();

    // 2ª cena: o backend voltou. A pessoa clica em "Tentar de novo"...
    server.use(http.get(`${API}/api/apod`, () => HttpResponse.json(APOD)));
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    // ...e o APOD aparece, sem recarregar a página
    expect(await screen.findByText(APOD.title)).toBeInTheDocument();
    expect(screen.queryByText("Não conseguimos carregar agora.")).not.toBeInTheDocument();
  });

  it("'Leia mais' abre o modal com o texto completo, e 'Fechar' fecha", async () => {
    server.use(http.get(`${API}/api/apod`, () => HttpResponse.json(APOD)));
    renderWithProviders(<DataComemorativa />);

    await userEvent.click(await screen.findByRole("button", { name: "Leia mais" }));

    const modal = screen.getByRole("dialog");
    expect(modal).toHaveTextContent(APOD.explanation);

    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
