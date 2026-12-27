import { beforeEach, describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { createRoutesStub } from "react-router";
import AccountLayout from "../../layouts/AccountLayout";
import type { TeamMember } from "../../services/types";
import { answerOverview } from "../../test/agenda";
import { renderWithProviders } from "../../test/render";
import { server } from "../../test/server";
import ActivitiesPage from "./Activities";
import TeamPage from "./Team";

const MARINA = {
  id: "marina",
  name: "Marina Lopes",
  email: "marina@exemplo.com",
  role: "owner",
  emailConfirmed: true,
  twoFactor: true,
  demoUntil: null as string | null,
};
const member = (id: string, name: string, changes: Partial<TeamMember> = {}): TeamMember => ({
  id,
  name,
  email: `${id}@exemplo.com`,
  phone: "(62) 99999-0000",
  role: "guide",
  active: true,
  invited: false,
  nextNights: 0,
  ...changes,
});
const PERMISSIONS = [
  { action: "Abrir noites", guide: "never", owner: "always" },
  { action: "Ver quem vai em uma noite", guide: "ownNights", owner: "always" },
];
const TEAM_PAGE = "/trilha-celeste/conta/equipe";
const ACTIVITIES_PAGE = "/trilha-celeste/conta/atividades";

let people: TeamMember[];
const teamIs = (...team: TeamMember[]) => (people = team);

function open(address: string, me: object = MARINA) {
  server.use(http.get("*/v1/me", () => HttpResponse.json({ user: me })));
  const Site = createRoutesStub([
    {
      Component: AccountLayout,
      children: [
        { path: "/trilha-celeste/conta", Component: () => <h1>Início da conta</h1> },
        { path: TEAM_PAGE, Component: TeamPage },
        { path: ACTIVITIES_PAGE, Component: ActivitiesPage },
      ],
    },
  ]);
  renderWithProviders(<Site initialEntries={[address]} />);
  return userEvent.setup();
}
const cardOf = async (name: string) =>
  (await screen.findByRole("heading", { level: 2, name })).closest("li")!;

beforeEach(() => {
  // O jsdom não tem janela modal
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  teamIs(member("marina", "Marina Lopes", { role: "owner" }), member("bia", "Bia Santos"));
  server.use(
    answerOverview(),
    http.get("*/v1/team", () => HttpResponse.json({ data: people, permissions: PERMISSIONS })),
  );
});

describe("A equipe", () => {
  it("mostra as pessoas e a tabela que veio do servidor. A dona não perde o próprio acesso", async () => {
    open(TEAM_PAGE);
    expect(within(await cardOf("Marina Lopes")).queryByRole("button")).not.toBeInTheDocument();
    const row = screen.getByRole("row", { name: /Ver quem vai/ });
    expect(row).toHaveTextContent("Só nas próprias noites");
    expect(screen.getByRole("row", { name: /Abrir noites/ })).toHaveTextContent("NãoSim");
  });

  it("convida um guia, e ele aparece com o convite enviado", async () => {
    let sent: unknown;
    server.use(
      http.post("*/v1/team", async ({ request }) => {
        sent = await request.json();
        const lia = member("lia", "Lia Costa", { invited: true });
        teamIs(...people, lia);
        return HttpResponse.json(lia, { status: 201 });
      }),
    );
    const user = open(TEAM_PAGE);
    await user.click(await screen.findByRole("button", { name: "Convidar guia" }));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("Nome e sobrenome"), "Lia Costa");
    await user.type(within(dialog).getByLabelText("E-mail"), "lia@exemplo.com");
    await user.type(within(dialog).getByLabelText("WhatsApp"), "62999990050");
    await user.click(within(dialog).getByRole("button", { name: "Convidar" }));

    expect(await screen.findByText(/O convite vai para lia@exemplo.com/)).toBeInTheDocument();
    expect(sent).toEqual({ name: "Lia Costa", email: "lia@exemplo.com", phone: "(62) 99999-0050" });
    const card = await cardOf("Lia Costa");
    expect(card).toHaveTextContent("Guia, convite enviado");
    expect(within(card).getByRole("button", { name: /Reenviar convite/ })).toBeInTheDocument();
  });

  it("um e-mail repetido mostra o erro no campo", async () => {
    const error = "Esse e-mail já está cadastrado";
    server.use(
      http.post("*/v1/team", () =>
        HttpResponse.json({ error, details: { email: error } }, { status: 409 }),
      ),
    );
    const user = open(TEAM_PAGE);
    await user.click(await screen.findByRole("button", { name: "Convidar guia" }));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("Nome e sobrenome"), "Lia Costa");
    await user.type(within(dialog).getByLabelText("E-mail"), "lia@exemplo.com");
    await user.type(within(dialog).getByLabelText("WhatsApp"), "62999990050");
    await user.click(within(dialog).getByRole("button", { name: "Convidar" }));
    expect(await within(dialog).findByText(error)).toBeInTheDocument();
    expect(within(dialog).getByLabelText("E-mail")).toBeInvalid();
  });

  it("retira o acesso depois de confirmar, e pode devolver", async () => {
    const sent: unknown[] = [];
    server.use(
      http.put("*/v1/team/bia/access", async ({ request }) => {
        const body = (await request.json()) as { active: boolean };
        sent.push(body);
        const bia = member("bia", "Bia Santos", body);
        teamIs(people[0]!, bia);
        return HttpResponse.json(bia);
      }),
    );
    const user = open(TEAM_PAGE);
    await user.click(await screen.findByRole("button", { name: "Retirar acesso de Bia Santos" }));
    expect(sent).toEqual([]);
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", { name: "Retirar acesso" }),
    );
    expect(await screen.findByText("O acesso de Bia Santos foi retirado.")).toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: "Devolver acesso de Bia Santos" }));
    expect(await screen.findByText("Bia Santos já pode entrar de novo.")).toBeInTheDocument();
    expect(sent).toEqual([{ active: false }, { active: true }]);
  });

  it("com noites marcadas, leva às noites em vez de retirar", async () => {
    teamIs(member("bia", "Bia Santos", { nextNights: 4 }));
    const user = open(TEAM_PAGE);
    await user.click(await screen.findByRole("button", { name: /Retirar acesso/ }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("ainda guia 4 noites");
    expect(within(dialog).queryByRole("button", { name: "Retirar acesso" })).toBeNull();
    expect(within(dialog).getByRole("link", { name: "Ver as noites" })).toHaveAttribute(
      "href",
      "/trilha-celeste/conta/agenda?guia=bia&modo=lista",
    );
  });
});

describe("As atividades", () => {
  it("mostra quem mudou o quê e troca de página", async () => {
    server.use(
      http.get("*/v1/activities", ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get("page"));
        const row = {
          id: `a${page}`,
          date: "2026-12-27T01:43:00.000Z",
          person: "Marina Lopes",
          text: `Mudança da página ${page}`,
        };
        return HttpResponse.json({ data: [row], page, pageSize: 20, total: 21 });
      }),
    );
    const user = open(ACTIVITIES_PAGE);
    expect(await screen.findByText("Mudança da página 1")).toBeInTheDocument();
    expect(screen.getByText(/22:43/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mais novas" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Mais antigas" }));
    expect(await screen.findByText("Mudança da página 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mais antigas" })).toBeDisabled();
  });
});

it.each([TEAM_PAGE, ACTIVITIES_PAGE])("o guia não entra em %s", async (address) => {
  open(address, { ...MARINA, role: "guide" });
  expect(await screen.findByText("Início da conta")).toBeInTheDocument();
});
