import { expect, it } from "vitest";
import { screen } from "@testing-library/react";
import { createRoutesStub } from "react-router";
import { renderWithProviders } from "../../test/render";
import Privacy from ".";

function open(address: string) {
  const Site = createRoutesStub([{ path: "*", Component: Privacy }]);
  renderWithProviders(<Site initialEntries={[address]} />);
}

it("conta os prazos e leva a Meus dados", () => {
  open("/privacidade");
  expect(screen.getByText(/apagados 6 meses depois do passeio/)).toBeInTheDocument();
  expect(screen.getByText(/apagados depois de 1 ano/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Abrir Meus dados" })).toHaveAttribute(
    "href",
    "/conta/dados",
  );
});

it("existe em inglês", () => {
  open("/en/privacy");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Your data is yours");
  expect(screen.getByText(/Erased 6 months after the tour/)).toBeInTheDocument();
});
