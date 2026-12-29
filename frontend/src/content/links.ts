/*
 * PARA ONDE CADA LINK LEVA
 * No site público, use linksIn (ou useLinks, na tela): as páginas dele existem em dois idiomas.
 */
import { pageAddress, type SiteLanguage } from "../lib/language";

const CODE = "https://github.com/rejuno/cosmicflow";

function publicLinks(language: SiteLanguage) {
  const tour = (slug: string) => pageAddress("tour", language, slug);
  const explore = pageAddress("explore", language);
  const about = pageAddress("about", language);
  return {
    home: pageAddress("home", language),
    tours: pageAddress("tours", language),
    tour,
    // Abre a página do passeio já na caixa de reserva, com a noite e o grupo escolhidos
    chooseNight: (slug: string, date?: string, people?: number) => {
      const choice = new URLSearchParams();
      if (date) choice.set("noite", date);
      if (people) choice.set("pessoas", String(people));
      return `${tour(slug)}${choice.size ? `?${choice}` : ""}#reservar`;
    },
    explore,
    forecast: `${explore}#ceu-local`,
    about,
    contact: `${about}#contato`,
    questions: `${about}#perguntas`,
    privacy: pageAddress("privacy", language),
  };
}

export const LINKS = {
  ...publicLinks("pt"),
  signIn: "/trilha-celeste/entrar",
  signUp: "/trilha-celeste/criar-conta",
  forgot: "/trilha-celeste/esqueci-a-senha",
  // Os três abaixo são abertos pelo e-mail. Quem escreve o link é o servidor (domain/messages.ts)
  newPassword: "/trilha-celeste/nova-senha",
  confirmEmail: "/trilha-celeste/confirmar-email",
  reschedule: "/trilha-celeste/remarcar",
  account: "/trilha-celeste/conta",
  trips: "/trilha-celeste/conta/viagens",
  // part: a aba que já vem aberta
  trip: (id: string, part?: "preparar" | "ceu" | "reserva") =>
    `/trilha-celeste/conta/viagem?reserva=${id}${part ? `&parte=${part}` : ""}`,
  messages: "/trilha-celeste/conta/mensagens",
  message: (id: string) => `/trilha-celeste/conta/mensagens?mensagem=${id}`,
  details: "/trilha-celeste/conta/dados",
  agenda: "/trilha-celeste/conta/agenda",
  // A agenda aberta em lista, no mês e no passeio da noite
  agendaOf: ({ date, tour }: { date: string; tour: { slug: string } }) =>
    `/trilha-celeste/conta/agenda?mes=${date.slice(0, 7)}&passeio=${tour.slug}&modo=lista`,
  night: (id: string) => `/trilha-celeste/conta/noite?noite=${id}`,
  bookings: "/trilha-celeste/conta/reservas",
  bookingsToCheck: "/trilha-celeste/conta/reservas?periodo=passadas&situacao=conferir",
  bookingsWaiting: "/trilha-celeste/conta/reservas?periodo=todas&situacao=esperando",
  customers: "/trilha-celeste/conta/clientes",
  customer: (id: string) => `/trilha-celeste/conta/cliente?cliente=${id}`,
  finance: "/trilha-celeste/conta/financeiro",
  officeTours: "/trilha-celeste/conta/passeios",
  team: "/trilha-celeste/conta/equipe",
  sky: "/trilha-celeste/conta/ceu",
  activities: "/trilha-celeste/conta/atividades",
  nightsDone: "/trilha-celeste/conta/noites-feitas",
  daysOff: "/trilha-celeste/conta/folgas",
  book: "/trilha-celeste/reservar",
  receipt: (id: string) => `/trilha-celeste/comprovante?reserva=${id}`,
  code: CODE,
  // Quem fez e cuida do projeto
  maker: "https://www.linkedin.com/in/renatajnovais/",
  // "Como foi feito": o LEIA-ME e as decisões, no GitHub
  backstage: `${CODE}#readme`,
};

const IN: Record<SiteLanguage, typeof LINKS> = {
  pt: LINKS,
  en: { ...LINKS, ...publicLinks("en") },
};
export const linksIn = (language: SiteLanguage) => IN[language];
