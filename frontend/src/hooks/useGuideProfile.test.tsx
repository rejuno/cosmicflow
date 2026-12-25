import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import { findGuide } from "../content/guides";
import { renderWithProviders } from "../test/render";
import { API, server } from "../test/server";
import { useGuideProfile } from "./useGuideProfile";

const night = (id: string, date: string, guide: string, freeSeats = 4) => ({
  id,
  date,
  startsAt: `${date}T23:30:00.000Z`,
  seats: 10,
  freeSeats,
  guide: { name: guide },
  tour: { slug: "observacao", name: "Observação guiada", priceCents: 18000 },
  sky: { status: "too_early" },
});

function Page() {
  const profile = useGuideProfile(findGuide("Caio Reis"));
  return (
    <>
      <button type="button" {...profile.hover} onClick={profile.open}>
        Com Caio
      </button>
      {profile.element}
    </>
  );
}

beforeEach(() => {
  // O jsdom não tem janela modal
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  server.use(
    http.get(`${API}/v1/nights`, () =>
      HttpResponse.json({
        data: [
          night("n1", "2027-01-02", "Caio Reis", 0),
          night("n2", "2027-01-03", "Bia Santos"),
          night("n3", "2027-01-08", "Caio Reis"),
        ],
      }),
    ),
  );
  const Site = createRoutesStub([{ path: "/", Component: Page }]);
  renderWithProviders(<Site />);
});

const card = () => document.querySelector(".guide-card");
const trigger = () => screen.getByRole("button", { name: "Com Caio" });

describe("O perfil do guia", () => {
  it("Enter abre o perfil, só com as noites dele que têm vaga, e fechar devolve o foco", async () => {
    const user = userEvent.setup();
    await user.tab();
    await user.keyboard("{Enter}");

    const dialog = screen.getByRole("dialog", { name: "Caio Reis" });
    expect(within(dialog).getByRole("heading", { name: "Caio Reis" })).toHaveFocus();
    const nights = await within(dialog).findAllByRole("link");
    expect(nights).toHaveLength(1);
    expect(nights[0]).toHaveAttribute(
      "href",
      "/trilha-celeste/passeios/observacao?noite=2027-01-08#reservar",
    );

    await user.click(within(dialog).getByRole("button", { name: "Fechar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
    expect(card()).toBeNull();
  });

  it("o mouse mostra o cartão, que não some no caminho até ele", async () => {
    fireEvent.pointerEnter(trigger(), { pointerType: "mouse" });
    await waitFor(() => expect(card()).not.toBeNull());

    fireEvent.pointerLeave(trigger(), { pointerType: "mouse" });
    fireEvent.pointerEnter(card()!, { pointerType: "mouse" });
    await new Promise((done) => setTimeout(done, 300));
    expect(card()).not.toBeNull();

    await userEvent.click(within(card() as HTMLElement).getByText("Ver perfil completo"));
    expect(screen.getByRole("dialog", { name: "Caio Reis" })).toBeInTheDocument();
    expect(card()).toBeNull();
  });

  it("o toque não mostra o cartão, e a tecla Esc fecha o que o teclado abriu", async () => {
    fireEvent.pointerEnter(trigger(), { pointerType: "touch" });
    await new Promise((done) => setTimeout(done, 200));
    expect(card()).toBeNull();

    const user = userEvent.setup();
    await user.tab();
    expect(card()).not.toBeNull();
    await user.keyboard("{Escape}");
    expect(card()).toBeNull();
  });
});
