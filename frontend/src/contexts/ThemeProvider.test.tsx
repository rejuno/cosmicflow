import { describe, it, expect, beforeEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import ThemeProvider from "./ThemeProvider";
import { useTheme } from "./ThemeContext";

function Tema() {
  const { isDark, toggleTheme } = useTheme();
  return <button onClick={toggleTheme}>{isDark ? "escuro" : "claro"}</button>;
}

const pagina = (
  <ThemeProvider>
    <Tema />
  </ThemeProvider>
);

beforeEach(() => {
  localStorage.clear();
  document.documentElement.classList.remove("dark");
});

describe("Tema", () => {
  it("o botão troca o tema, marca o <html> e guarda a escolha", async () => {
    render(pagina);

    await userEvent.click(screen.getByRole("button", { name: "claro" }));

    expect(screen.getByRole("button", { name: "escuro" })).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark");
    expect(localStorage.getItem("theme")).toBe("dark");
  });

  it("a página pronta sai clara e passa para o tema salvo sem o React acusar diferença", async () => {
    localStorage.setItem("theme", "dark");
    const container = document.createElement("div");
    container.innerHTML = renderToString(pagina);
    expect(container).toHaveTextContent("claro");

    const erros: unknown[] = [];
    await act(async () => {
      hydrateRoot(container, pagina, { onRecoverableError: (erro) => erros.push(erro) });
    });

    expect(container).toHaveTextContent("escuro");
    expect(erros).toEqual([]);
  });
});
