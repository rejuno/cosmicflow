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
    // index: a página do próprio "/", ou seja, o dashboard
    index("Dashboard.tsx"),
    // "*": qualquer endereço que não bateu com nenhum acima → 404
    route("*", "pages/NotFound/index.tsx"),
  ]),
  // A Trilha Celeste mora neste endereço até as páginas ficarem prontas. Depois, passa para o "/"
  layout("layouts/AgencyLayout.tsx", [
    ...inTwoLanguages("home", "pages/Home/index.tsx"),
    ...inTwoLanguages("tours", "pages/Tours/index.tsx"),
    ...inTwoLanguages("tour", "pages/TourDetails/index.tsx"),
    ...inTwoLanguages("explore", "pages/Explore/index.tsx"),
    ...inTwoLanguages("about", "pages/About/index.tsx"),
    ...inTwoLanguages("privacy", "pages/Privacy/index.tsx"),
    route("trilha-celeste/reservar", "pages/Reserve/index.tsx"),
    route("trilha-celeste/comprovante", "pages/Receipt/index.tsx"),
  ]),
  // Para quem entrou: a tela toda, com o menu do sistema
  layout("layouts/AccountLayout.tsx", [
    route("trilha-celeste/conta", "pages/Account/index.tsx"),
    route("trilha-celeste/conta/viagens", "pages/Account/Trips.tsx"),
    route("trilha-celeste/conta/viagem", "pages/Account/Trip.tsx"),
    route("trilha-celeste/conta/mensagens", "pages/Account/Messages.tsx"),
    route("trilha-celeste/conta/agenda", "pages/Office/Agenda.tsx"),
    route("trilha-celeste/conta/noite", "pages/Office/Night.tsx"),
    route("trilha-celeste/conta/reservas", "pages/Office/Bookings.tsx"),
    route("trilha-celeste/conta/clientes", "pages/Office/Customers.tsx"),
    route("trilha-celeste/conta/cliente", "pages/Office/Customer.tsx"),
    route("trilha-celeste/conta/financeiro", "pages/Office/Finance.tsx"),
    route("trilha-celeste/conta/passeios", "pages/Office/Tours.tsx"),
    route("trilha-celeste/conta/equipe", "pages/Office/Team.tsx"),
    route("trilha-celeste/conta/ceu", "pages/Office/Sky.tsx"),
    route("trilha-celeste/conta/atividades", "pages/Office/Activities.tsx"),
    route("trilha-celeste/conta/noites-feitas", "pages/Guide/NightsDone.tsx"),
    route("trilha-celeste/conta/folgas", "pages/Guide/DaysOff.tsx"),
    route("trilha-celeste/conta/dados", "pages/Account/Details.tsx"),
  ]),
  // Entrar e criar conta ocupam a tela toda, sem o menu do site
  layout("layouts/AccessLayout.tsx", [
    route("trilha-celeste/entrar", "pages/SignIn/index.tsx"),
    route("trilha-celeste/criar-conta", "pages/SignUp/index.tsx"),
    route("trilha-celeste/esqueci-a-senha", "pages/ForgotPassword/index.tsx"),
    route("trilha-celeste/nova-senha", "pages/NewPassword/index.tsx"),
    route("trilha-celeste/confirmar-email", "pages/ConfirmEmail/index.tsx"),
    route("trilha-celeste/remarcar", "pages/Reschedule/index.tsx"),
  ]),
] satisfies RouteConfig;
