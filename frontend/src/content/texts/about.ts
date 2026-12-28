import { inTwoLanguages } from "../../lib/language";

type Text = { title: string; text: string };

export const ABOUT = inTwoLanguages({
  pt: {
    meta: {
      title: "Sobre a agência e os guias · Trilha Celeste",
      description:
        "Conheça a história da Trilha Celeste, os guias, os cuidados de cada noite e as respostas para as perguntas mais comuns.",
    },
    hero: {
      title: "Levamos você para ver *o céu do cerrado*",
      text: "A Trilha Celeste nasceu em Alto Paraíso de Goiás, debaixo de um dos céus mais estrelados do Brasil.",
    },
    story: {
      title: "Nossa *história*",
      chapters: [
        {
          title: "Um telescópio e os vizinhos",
          text: "Tudo começou com a Marina, astrônoma, e um telescópio apontado para o céu de Alto Paraíso. Os vizinhos foram chegando para olhar também.",
        },
        {
          title: "Chegaram o Caio e a Bia",
          text: "O Caio transforma constelação em piada. A Bia não deixa ninguém passar frio. Com os três juntos, viramos uma agência.",
        },
        {
          title: "Três lugares, a noite certa",
          text: "Hoje levamos grupos pequenos para três lugares da Chapada dos Veadeiros, sempre de olho na noite com mais chance de céu aberto.",
        },
      ] as Text[],
    },
    quote: "A gente prefere adiar a levar você *para olhar nuvem*",
    care: {
      title: "Como é uma noite *com a gente*",
      items: [
        { title: "Nota do céu", text: "Nuvens, Lua e escuro viram uma nota de 0 a 10." },
        {
          title: "Telescópio de 10 polegadas",
          text: "Para ver crateras da Lua e os anéis de Saturno.",
        },
        { title: "Grupos pequenos", text: "No máximo 12 pessoas por noite." },
        { title: "Outra data sem custo", text: "Se o céu fechar, a gente remarca com você." },
        { title: "Pague no local", text: "Em dinheiro, Pix ou cartão, só no dia." },
        { title: "Para crianças também", text: "Uma noite em família, a partir de 6 anos." },
      ] as Text[],
    },
    numbers: {
      nights: "noites abertas para reserva",
      people: "pessoas com vaga garantida",
      places: "lugares na Chapada dos Veadeiros",
      inches: "polegadas de telescópio",
    },
    guides: {
      title: "Quem leva *você*",
      portrait: (name: string) => `Retrato de ${name}`,
      profileOf: (name: string) => `: ${name}`,
      credit: "Fotos dos guias: Freepik (imagens ilustrativas).",
    },
    questions: {
      title: "Perguntas *frequentes*",
      items: [
        {
          title: "Como funciona a nota do céu?",
          text: "Juntamos a previsão de nuvens das horas escuras, o horário em que escurece e quanto a Lua ilumina. A partir de 7, é uma ótima noite.",
        },
        {
          title: "E se o céu fechar no dia?",
          text: "A gente acompanha a previsão todo dia. Se a nota cair, avisamos e oferecemos outra data sem custo.",
        },
        {
          title: "Até quando posso cancelar?",
          text: "Até 48 horas antes, direto na área do cliente. Se a previsão ficar ruim, você pode cancelar até a hora do passeio.",
        },
        {
          title: "Como pago?",
          text: "No local, em dinheiro, Pix ou cartão. A reserva garante sua vaga.",
        },
        {
          title: "Crianças podem ir?",
          text: "Sim. A Noite das constelações em família é pensada para crianças a partir de 6 anos.",
        },
      ] as Text[],
    },
    contact: {
      title: "Fale com *a gente*",
      place: "Alto Paraíso de Goiás, Chapada dos Veadeiros",
      honest:
        "A Trilha Celeste é uma agência fictícia, e este e-mail não recebe mensagens. O site e o sistema são de verdade: foram feitos por Renata, e o código está aberto.",
      code: "Ver o projeto no GitHub",
      demo: "Testar a demonstração",
    },
  },
  en: {
    meta: {
      title: "About the agency and the guides · Trilha Celeste",
      description:
        "Get to know the story of Trilha Celeste, the guides, how we take care of each night and the answers to the most common questions.",
    },
    hero: {
      title: "We take you to see *the sky of the cerrado*",
      text: "Trilha Celeste was born in Alto Paraíso de Goiás, under one of the starriest skies in Brazil.",
    },
    story: {
      title: "Our *story*",
      chapters: [
        {
          title: "A telescope and the neighbors",
          text: "It all started with Marina, an astronomer, and a telescope pointed at the sky of Alto Paraíso. The neighbors came along to look too.",
        },
        {
          title: "Then came Caio and Bia",
          text: "Caio turns constellations into jokes. Bia never lets anyone get cold. With the three of them together, we became an agency.",
        },
        {
          title: "Three places, the right night",
          text: "Today we take small groups to three places in Chapada dos Veadeiros, always looking for the night with the best chance of a clear sky.",
        },
      ],
    },
    quote: "We would rather postpone than take you *to look at clouds*",
    care: {
      title: "What a night *with us* is like",
      items: [
        { title: "Sky score", text: "Clouds, Moon and darkness become a score from 0 to 10." },
        { title: "10-inch telescope", text: "To see craters on the Moon and the rings of Saturn." },
        { title: "Small groups", text: "No more than 12 people per night." },
        {
          title: "Another date at no cost",
          text: "If the sky clouds over, we reschedule with you.",
        },
        { title: "Pay on site", text: "In cash, Pix or card, only on the day." },
        { title: "For children too", text: "A family night, for ages 6 and up." },
      ],
    },
    numbers: {
      nights: "nights open for booking",
      people: "people with a guaranteed seat",
      places: "places in Chapada dos Veadeiros",
      inches: "inches of telescope",
    },
    guides: {
      title: "Who takes *you*",
      portrait: (name) => `Portrait of ${name}`,
      profileOf: (name) => `: ${name}`,
      credit: "Photos of the guides: Freepik (illustrative images).",
    },
    questions: {
      title: "Frequently asked *questions*",
      items: [
        {
          title: "How does the sky score work?",
          text: "We combine the cloud forecast for the dark hours, the time it gets dark and how much light the Moon gives. From 7 up, it is a great night.",
        },
        {
          title: "What if the sky clouds over on the day?",
          text: "We follow the forecast every day. If the score drops, we let you know and offer another date at no cost.",
        },
        {
          title: "Until when can I cancel?",
          text: "Up to 48 hours before, in the customer area. If the forecast turns bad, you can cancel until the tour starts.",
        },
        {
          title: "How do I pay?",
          text: "On site, in cash, Pix or card. Your booking guarantees your seat.",
        },
        {
          title: "Can children come?",
          text: "Yes. Family constellation night is made for children aged 6 and up.",
        },
      ],
    },
    contact: {
      title: "Talk to *us*",
      place: "Alto Paraíso de Goiás, Chapada dos Veadeiros, Brazil",
      honest:
        "Trilha Celeste is a fictional agency, and this e-mail does not receive messages. The website and the system are real: they were made by Renata, and the code is open.",
      code: "See the project on GitHub",
      demo: "Try the demo (in Portuguese)",
    },
  },
});
