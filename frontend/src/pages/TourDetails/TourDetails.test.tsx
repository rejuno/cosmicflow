import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import { renderWithProviders } from "../../test/render";
import { API, server } from "../../test/server";
import TourDetails from ".";

beforeEach(() => {
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
});

const night = (date: string, extra: object = {}) => ({
  id: date,
  date,
  startsAt: `${date}T23:30:00.000Z`,
  seats: 10,
  freeSeats: 10,
  guide: { name: "Caio Reis" },
  tour: { slug: "observacao", name: "Observação guiada", priceCents: 18000 },
  sky: { status: "too_early" },
  ...extra,
});
const scored = (score: number) => ({ sky: { status: "available", score, level: "fair" } });

const NIGHTS = [
  night("2026-12-25", scored(5)),
  night("2026-12-26", { ...scored(6.5), freeSeats: 3, guide: { name: "Bia Santos" } }),
  // De outro passeio, com nota melhor: não pode aparecer aqui
  night("2026-12-27", {
    ...scored(9),
    tour: { slug: "familia", name: "Noite em família", priceCents: 12000 },
  }),
  ...Array.from({ length: 9 }, (_, i) => night(`2027-01-1${i}`)),
];

function backend(nights: unknown[] = NIGHTS) {
  server.use(
    http.get(`${API}/v1/tours`, () =>
      HttpResponse.json({
        data: [
          {
            slug: "observacao",
            name: "Observação guiada",
            summary: "Céu.",
            priceCents: 18000,
            place: { name: "Alto Paraíso" },
          },
        ],
      }),
    ),
    http.get(`${API}/v1/nights`, () => HttpResponse.json({ data: nights })),
  );
}

function open(address = "/trilha-celeste/passeios/observacao") {
  const Site = createRoutesStub([
    { path: "/trilha-celeste/passeios/:slug", Component: TourDetails },
  ]);
  renderWithProviders(<Site initialEntries={[address]} />);
}

const box = () => screen.getByRole("complementary", { name: "Reservar" });
const nights = () => within(box()).findAllByRole("radio");
const checked = () => within(box()).getByRole("radio", { checked: true });

describe("Página do passeio: escolher a noite", () => {
  it("sugere a noite de melhor nota deste passeio e mostra o total para 2 pessoas", async () => {
    backend();
    open();
    await nights();

    expect(checked()).toHaveAccessibleName("sábado, 26 de dezembro, nota do céu 6,5");
    expect(box()).toHaveTextContent(/Total no diaR\$\s360/);
    expect(box()).toHaveTextContent("3 vagas");
  });

  it("se o grupo cresce e não cabe mais, troca para uma noite em que cabe", async () => {
    backend();
    open();
    await nights();
    const more = screen.getByRole("button", { name: "Mais uma pessoa" });

    await userEvent.click(more);
    await userEvent.click(more);
    expect(
      screen.getByRole("radio", { name: "sábado, 26 de dezembro, só 3 vagas" }),
    ).toBeDisabled();
    expect(checked()).toHaveAccessibleName("sexta-feira, 25 de dezembro, nota do céu 5,0");
    expect(box()).toHaveTextContent(/Total no diaR\$\s720/);
  });

  it("leva a noite e o grupo para a página de confirmar", async () => {
    backend();
    open();
    await nights();
    expect(within(box()).getByRole("link", { name: "Reservar esta noite" })).toHaveAttribute(
      "href",
      "/trilha-celeste/reservar?passeio=observacao&noite=2026-12-26&pessoas=2",
    );
  });

  it("com tudo lotado, diz isso e oferece o contato", async () => {
    backend([night("2026-12-26", { freeSeats: 0 })]);
    open();
    await waitFor(() => expect(box()).toHaveTextContent("estão lotadas"));
  });

  it("o guia e a noite acompanham a escolha da pessoa", async () => {
    backend();
    open();
    const [friday] = await nights();
    expect(screen.getByRole("heading", { name: "Bia Santos leva você" })).toBeInTheDocument();

    await userEvent.click(friday);
    expect(friday).toBeChecked();
    expect(screen.getByRole("heading", { name: "Caio Reis leva você" })).toBeInTheDocument();
  });

  it("mostra 9 datas e abre o resto quando a pessoa pede", async () => {
    backend();
    open();
    expect(await nights()).toHaveLength(9);
    await userEvent.click(screen.getByRole("button", { name: "Ver mais 2 datas" }));
    expect(await nights()).toHaveLength(11);
  });

  it("respeita a noite e o grupo que vieram no link, mesmo longe", async () => {
    backend();
    open("/trilha-celeste/passeios/observacao?noite=2027-01-18&pessoas=4");
    await nights();
    expect(checked()).toHaveAccessibleName("segunda-feira, 18 de janeiro, sem nota");
    expect(box()).toHaveTextContent("A nota do céu sai 7 dias antes");
    expect(box()).toHaveTextContent(/Total no diaR\$\s720/);
  });

  it.each(["pessoas=999&noite=ontem", "pessoas=-3", "pessoas=abc"])(
    "link com valor estranho (%s) não quebra a página",
    async (query) => {
      backend();
      open(`/trilha-celeste/passeios/observacao?${query}`);
      await nights();
      const people = Number(within(box()).getAllByRole("status")[0].textContent);
      expect(people).toBeGreaterThanOrEqual(1);
      expect(people).toBeLessThanOrEqual(8);
    },
  );
});

describe("Página do passeio: textos e fotos", () => {
  it("calcula os horários do roteiro a partir da saída", async () => {
    backend();
    open();
    await nights();
    const step = screen.getByRole("heading", { name: "Hora do telescópio" }).closest("li");
    expect(step).toHaveTextContent("21h30");
  });

  it("troca a foto grande e o crédito", async () => {
    backend();
    open();
    await userEvent.click(
      screen.getByRole("button", { name: "Ver foto: A Via Láctea sobre o cerrado" }),
    );
    expect(screen.getByRole("img", { name: /Via Láctea atravessando/ })).toBeInTheDocument();
    expect(screen.getByText(/Renata Rocha/)).toBeInTheDocument();
  });
});

describe("Página do passeio: espera, vazio e erro", () => {
  it("enquanto o servidor acorda, os textos já estão lá e a caixa explica a espera", () => {
    server.use(http.get(`${API}/v1/*`, () => delay("infinite")));
    open();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Observação guiada");
    expect(box()).toHaveTextContent("pode levar até 1 minuto");
    expect(screen.getByText("+2h30")).toBeInTheDocument();
  });

  it("sem noite marcada, oferece o contato", async () => {
    backend([]);
    open();
    await waitFor(() => expect(box()).toHaveTextContent("Sem datas abertas agora"));
    expect(within(box()).queryByText("Reservar esta noite")).not.toBeInTheDocument();
  });

  it("se falha, avisa e deixa tentar de novo", async () => {
    server.use(http.get(`${API}/v1/*`, () => HttpResponse.error()));
    open();
    const retry = await within(box()).findByRole("button", { name: "Tentar de novo" });
    expect(box()).toHaveTextContent("Consulte");
    backend();
    await userEvent.click(retry);
    expect(await nights()).toHaveLength(9);
  });

  it("passeio que não existe mostra um aviso com saída", () => {
    open("/trilha-celeste/passeios/nada");
    expect(screen.getByRole("heading", { name: "Este passeio não existe" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver todos os passeios" })).toHaveAttribute(
      "href",
      "/trilha-celeste/passeios",
    );
  });
});
