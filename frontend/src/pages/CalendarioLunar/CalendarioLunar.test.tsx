import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse, delay } from "msw";
import { server, API } from "../../test/server";
import { renderWithProviders } from "../../test/render";
import CalendarioLunar from ".";

const APOD = {
  date: "2026-01-10",
  title: "Nebulosa de Teste",
  explanation: "Uma nebulosa que só existe nos testes.",
  url: "https://exemplo.com/nebulosa.jpg",
  media_type: "image",
};

// Atalhos para achar as coisas pelo nome que a pessoa (ou o leitor de tela) vê
const titulo = () => screen.getByRole("heading", { level: 1 });
const anterior = () => screen.getByRole("button", { name: "Mês anterior" });
const proximo = () => screen.getByRole("button", { name: "Próximo mês" });
const dia = (n: number) => screen.getByRole("button", { name: String(n) });

beforeEach(() => {
  vi.spyOn(navigator, "language", "get").mockReturnValue("pt-BR");
  // "Hoje" fixo em 15/jan/2026: o teste dá o mesmo resultado em qualquer dia do ano.
  // toFake: ["Date"] → só o relógio é falso; os timers (setTimeout) continuam reais.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 0, 15, 12));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("CalendarioLunar: navegação entre meses", () => {
  it("abre no mês atual, com a seta 'próximo' desligada (não há futuro)", () => {
    renderWithProviders(<CalendarioLunar />);

    expect(titulo()).toHaveTextContent("Janeiro de 2026");
    expect(proximo()).toBeDisabled();
    expect(anterior()).toBeEnabled();
  });

  it("as setas viram o ano um de cada vez, para trás e para frente", async () => {
    renderWithProviders(<CalendarioLunar />);

    await userEvent.click(anterior());
    expect(titulo()).toHaveTextContent("Dezembro de 2025");

    await userEvent.click(proximo());
    expect(titulo()).toHaveTextContent("Janeiro de 2026");
  });

  it("para em junho de 1995: seta 'anterior' desligada e dias antes do 16 bloqueados", async () => {
    renderWithProviders(<CalendarioLunar />);

    // Escolhe 1995 no seletor de ano. Janeiro/1995 não existe no APOD → ajusta para junho
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Ano" }), "1995");

    expect(titulo()).toHaveTextContent("Junho de 1995");
    expect(anterior()).toBeDisabled();
    expect(dia(15)).toBeDisabled();
    expect(dia(16)).toBeEnabled();
  });

  it("dias futuros ficam bloqueados", () => {
    renderWithProviders(<CalendarioLunar />);

    expect(dia(15)).toBeEnabled();
    expect(dia(16)).toBeDisabled();
  });
});

describe("CalendarioLunar: abrir um dia", () => {
  it("clicar num dia pede o APOD daquela data e mostra no modal", async () => {
    let dataPedida: string | null = null;
    server.use(
      http.get(`${API}/api/apod`, ({ request }) => {
        dataPedida = new URL(request.url).searchParams.get("date");
        return HttpResponse.json(APOD);
      }),
    );
    renderWithProviders(<CalendarioLunar />);

    await userEvent.click(dia(10));

    const modal = await screen.findByRole("dialog");
    expect(modal).toHaveTextContent(APOD.title);
    expect(modal).toHaveTextContent(APOD.explanation);
    expect(dataPedida).toBe("2026-01-10");
  });

  it("voltar a um dia já visto abre na hora, sem pedir de novo ao backend (cache)", async () => {
    let pedidos = 0;
    server.use(
      http.get(`${API}/api/apod`, () => {
        pedidos++;
        return HttpResponse.json(APOD);
      }),
    );
    renderWithProviders(<CalendarioLunar />);

    await userEvent.click(dia(10));
    await screen.findByRole("dialog");
    await userEvent.click(screen.getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await userEvent.click(dia(10));

    // getBy (não findBy): o modal tem que estar lá NA HORA, sem esperar a rede
    expect(screen.getByRole("dialog")).toHaveTextContent(APOD.title);
    expect(pedidos).toBe(1);
  });

  it("Esc cancela enquanto carrega, e o modal não abre", async () => {
    // Backend que nunca responde: o dia fica "carregando" para sempre
    server.use(
      http.get(`${API}/api/apod`, async () => {
        await delay("infinite");
        return HttpResponse.json(APOD);
      }),
    );
    renderWithProviders(<CalendarioLunar />);

    await userEvent.click(dia(10));
    expect(dia(10)).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeInTheDocument();

    await userEvent.keyboard("{Escape}");

    expect(dia(10)).toHaveAttribute("aria-busy", "false");
    expect(screen.queryByRole("button", { name: "Cancelar" })).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
