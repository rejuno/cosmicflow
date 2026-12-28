/*
 * PARA ONDE CADA LINK LEVA
 * As páginas que ainda não existem aqui abrem na demonstração. Quando uma fica pronta,
 * basta trocar o endereço dela neste arquivo.
 */
export const DEMO = "https://trilha-celeste.vercel.app";

const tourPage = (slug: string) => `/trilha-celeste/passeios/${slug}`;

export const LINKS = {
  home: "/trilha-celeste",
  explore: "/",
  tours: "/trilha-celeste/passeios",
  about: `${DEMO}/#/sobre`,
  contact: `${DEMO}/#/sobre#contato`,
  questions: `${DEMO}/#/sobre#perguntas`,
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
  office: `${DEMO}/#/painel`,
  backstage: `${DEMO}/#/bastidores`,
  forecast: `${DEMO}/#/explorar/local`,
  planets: `${DEMO}/#/explorar#planetas`,
  tour: tourPage,
  // Abre a página do passeio já na caixa de reserva, com a noite e o grupo escolhidos
  chooseNight: (slug: string, date?: string, people?: number) => {
    const choice = new URLSearchParams();
    if (date) choice.set("noite", date);
    if (people) choice.set("pessoas", String(people));
    return `${tourPage(slug)}${choice.size ? `?${choice}` : ""}#reservar`;
  },
  book: "/trilha-celeste/reservar",
  receipt: (id: string) => `/trilha-celeste/comprovante?reserva=${id}`,
  code: "https://github.com/rejuno/cosmicflow",
};
