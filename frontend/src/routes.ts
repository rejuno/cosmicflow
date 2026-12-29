/*
 * MAPA DE ROTAS: todos os endereços do site num lugar só.
 * Para criar uma página nova: acrescente uma linha aqui e o endereço dela em
 * react-router.config.ts, para ela já sair pronta na publicação.
 */
import { index, layout, route } from "@react-router/dev/routes";
import type { RouteConfig } from "@react-router/dev/routes";
import { PUBLIC_PAGES, type PublicPage } from "./lib/language";

// O mesmo arquivo em dois endereços: um por idioma. O id precisa ser diferente
const inTwoLanguages = (page: PublicPage, file: string) => [
  route(PUBLIC_PAGES[page].pt.slice(1), file),
  route(PUBLIC_PAGES[page].en.slice(1), file, { id: `${page}-en` }),
];

export default [
  layout("layouts/RootLayout.tsx", [
    // O CosmicDay, de onde o projeto nasceu (decisão 0026)
    route("cosmicday", "Dashboard.tsx"),
  ]),
  layout("layouts/AgencyLayout.tsx", [
    index("pages/Home/index.tsx"),
    route(PUBLIC_PAGES.home.en.slice(1), "pages/Home/index.tsx", { id: "home-en" }),
    ...inTwoLanguages("tours", "pages/Tours/index.tsx"),
    ...inTwoLanguages("tour", "pages/TourDetails/index.tsx"),
    ...inTwoLanguages("explore", "pages/Explore/index.tsx"),
    ...inTwoLanguages("about", "pages/About/index.tsx"),
    ...inTwoLanguages("privacy", "pages/Privacy/index.tsx"),
    route("reservar", "pages/Reserve/index.tsx"),
    route("comprovante", "pages/Receipt/index.tsx"),
    // "*": qualquer endereço que não bateu com nenhum outro → 404
    route("*", "pages/NotFound/index.tsx"),
  ]),
  // Para quem entrou: a tela toda, com o menu do sistema
  layout("layouts/AccountLayout.tsx", [
    route("conta", "pages/Account/index.tsx"),
    route("conta/viagens", "pages/Account/Trips.tsx"),
    route("conta/viagem", "pages/Account/Trip.tsx"),
    route("conta/mensagens", "pages/Account/Messages.tsx"),
    route("conta/agenda", "pages/Office/Agenda.tsx"),
    route("conta/noite", "pages/Office/Night.tsx"),
    route("conta/reservas", "pages/Office/Bookings.tsx"),
    route("conta/clientes", "pages/Office/Customers.tsx"),
    route("conta/cliente", "pages/Office/Customer.tsx"),
    route("conta/financeiro", "pages/Office/Finance.tsx"),
    route("conta/passeios", "pages/Office/Tours.tsx"),
    route("conta/equipe", "pages/Office/Team.tsx"),
    route("conta/ceu", "pages/Office/Sky.tsx"),
    route("conta/atividades", "pages/Office/Activities.tsx"),
    route("conta/noites-feitas", "pages/Guide/NightsDone.tsx"),
    route("conta/folgas", "pages/Guide/DaysOff.tsx"),
    route("conta/dados", "pages/Account/Details.tsx"),
  ]),
  // Entrar e criar conta ocupam a tela toda, sem o menu do site
  layout("layouts/AccessLayout.tsx", [
    route("entrar", "pages/SignIn/index.tsx"),
    route("criar-conta", "pages/SignUp/index.tsx"),
    route("esqueci-a-senha", "pages/ForgotPassword/index.tsx"),
    route("nova-senha", "pages/NewPassword/index.tsx"),
    route("confirmar-email", "pages/ConfirmEmail/index.tsx"),
    route("remarcar", "pages/Reschedule/index.tsx"),
  ]),
] satisfies RouteConfig;
