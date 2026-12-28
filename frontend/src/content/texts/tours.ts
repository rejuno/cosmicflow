import type { When } from "../../lib/departures";
import { inTwoLanguages } from "../../lib/language";

export const TOURS_PAGE = inTwoLanguages({
  pt: {
    meta: {
      title: "Passeios para ver estrelas na Chapada dos Veadeiros · Trilha Celeste",
      description:
        "Observação guiada, astrofotografia e noite em família. Compare a nota do céu de cada data, reserve agora e pague só no dia.",
    },
    hero: {
      title: "Escolha a sua *noite de estrelas*",
      text: "Passeios em grupos pequenos na Chapada dos Veadeiros. Você reserva agora e paga só no dia.",
      search: "Buscar saídas",
      when: "Quando",
      whenOptions: [
        ["any", "Qualquer data"],
        ["week", "Próximos 7 dias"],
        ["weekend", "Fim de semana"],
      ] as [When, string][],
      people: "Quem vai",
      tour: "Passeio",
      allTours: "Todos os passeios",
      submit: "Ver saídas",
    },
    cards: "Três jeitos de *ver o céu*",
    departures: {
      title: "Próximas *saídas*",
      waiting:
        "Buscando as próximas saídas… Se for a primeira visita do dia, pode levar até 1 minuto.",
      failed: "Não conseguimos buscar as datas agora.",
      found: (count: number, people: string) =>
        `${count} ${count === 1 ? "saída" : "saídas"} com vaga para ${people}`,
      noneForSearch: "Nenhuma saída com esses filtros",
      none: "Nenhuma saída marcada agora",
      clear: "Limpar busca",
      order: "Ordenar saídas",
      byDate: "Data mais próxima",
      bestSky: "Melhor céu",
      book: "Reservar",
      bookThis: (tour: string, date: string) => `Reservar ${tour}, ${date}`,
      tryAnother:
        "Tente outra data ou menos pessoas. Para grupos maiores, a gente monta uma noite só para vocês.",
      soon: "As próximas datas aparecem aqui assim que a agência marcar.",
      more: (count: number) => `Ver mais ${count}`,
    },
    included: "Tudo isso já está *no preço*",
    steps: {
      title: "Da reserva *até a noite*",
      items: [
        { title: "Escolha a noite", text: "Compare a nota do céu, a Lua e as vagas de cada data." },
        {
          title: "Reserve sem pagar",
          text: "A vaga fica no seu nome. O pagamento é só no dia.",
        },
        {
          title: "A gente cuida do céu",
          text: "Se a previsão piorar, avisamos e oferecemos outra data.",
        },
        {
          title: "Venha ver estrelas",
          text: "Traga um casaco. O resto está com a gente.",
        },
      ],
    },
    places: {
      title: "Nossos destinos",
      about: (label: string) => `${label} (aprox.)`,
      previous: "Destino anterior",
      next: "Próximo destino",
      see: (name: string) => `Ver ${name}`,
    },
    group: {
      title: "Uma noite só *para o seu grupo*",
      text: "Aniversário, pedido de casamento, escola ou empresa. Conte a ideia e a gente monta o passeio.",
    },
  },
  en: {
    meta: {
      title: "Stargazing tours in Chapada dos Veadeiros, Brazil · Trilha Celeste",
      description:
        "Guided stargazing, astrophotography and a family night. Compare the sky score of each date, book now and pay only on the day.",
    },
    hero: {
      title: "Choose your *night of stars*",
      text: "Small group tours in Chapada dos Veadeiros. Book now and pay only on the day.",
      search: "Search departures",
      when: "When",
      whenOptions: [
        ["any", "Any date"],
        ["week", "Next 7 days"],
        ["weekend", "Weekend"],
      ],
      people: "Who is going",
      tour: "Tour",
      allTours: "All tours",
      submit: "See departures",
    },
    cards: "Three ways to *see the sky*",
    departures: {
      title: "Next *departures*",
      waiting:
        "Looking for the next departures… On the first visit of the day, it can take up to 1 minute.",
      failed: "We could not load the dates right now.",
      found: (count, people) =>
        `${count} ${count === 1 ? "departure" : "departures"} with room for ${people}`,
      noneForSearch: "No departures match your search",
      none: "No departures scheduled right now",
      clear: "Clear search",
      order: "Sort departures",
      byDate: "Soonest date",
      bestSky: "Best sky",
      book: "Book",
      bookThis: (tour, date) => `Book ${tour}, ${date}`,
      tryAnother:
        "Try another date or fewer people. For larger groups, we can set up a night just for you.",
      soon: "The next dates show up here as soon as the agency schedules them.",
      more: (count) => `Show ${count} more`,
    },
    included: "All of this is *in the price*",
    steps: {
      title: "From booking *to the night*",
      items: [
        {
          title: "Pick the night",
          text: "Compare the sky score, the Moon and the seats of each date.",
        },
        {
          title: "Book without paying",
          text: "The seat is in your name. You pay only on the day.",
        },
        {
          title: "We watch the sky",
          text: "If the forecast gets worse, we let you know and offer another date.",
        },
        { title: "Come see the stars", text: "Bring a coat. We take care of the rest." },
      ],
    },
    places: {
      title: "Our destinations",
      about: (label) => `${label} (approx.)`,
      previous: "Previous destination",
      next: "Next destination",
      see: (name) => `See ${name}`,
    },
    group: {
      title: "A night just *for your group*",
      text: "Birthday, marriage proposal, school or company. Tell us your idea and we will put the tour together.",
    },
  },
});
