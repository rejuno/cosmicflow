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
  signIn: "/entrar",
  signUp: "/criar-conta",
  forgot: "/esqueci-a-senha",
  // Os três abaixo são abertos pelo e-mail. Quem escreve o link é o servidor (domain/messages.ts)
  newPassword: "/nova-senha",
  confirmEmail: "/confirmar-email",
  reschedule: "/remarcar",
  account: "/conta",
  trips: "/conta/viagens",
  // part: a aba que já vem aberta
  trip: (id: string, part?: "preparar" | "ceu" | "reserva") =>
    `/conta/viagem?reserva=${id}${part ? `&parte=${part}` : ""}`,
  messages: "/conta/mensagens",
  message: (id: string) => `/conta/mensagens?mensagem=${id}`,
  details: "/conta/dados",
  agenda: "/conta/agenda",
  // A agenda aberta em lista, no mês e no passeio da noite
  agendaOf: ({ date, tour }: { date: string; tour: { slug: string } }) =>
    `/conta/agenda?mes=${date.slice(0, 7)}&passeio=${tour.slug}&modo=lista`,
  night: (id: string) => `/conta/noite?noite=${id}`,
  bookings: "/conta/reservas",
  bookingsToCheck: "/conta/reservas?periodo=passadas&situacao=conferir",
  bookingsWaiting: "/conta/reservas?periodo=todas&situacao=esperando",
  customers: "/conta/clientes",
  customer: (id: string) => `/conta/cliente?cliente=${id}`,
  finance: "/conta/financeiro",
  officeTours: "/conta/passeios",
  team: "/conta/equipe",
  sky: "/conta/ceu",
  activities: "/conta/atividades",
  nightsDone: "/conta/noites-feitas",
  daysOff: "/conta/folgas",
  book: "/reservar",
  receipt: (id: string) => `/comprovante?reserva=${id}`,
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
