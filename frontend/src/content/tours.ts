/*
 * O QUE VAI PRONTO NA PÁGINA sobre cada passeio: o Google e quem abre com o servidor dormindo já leem.
 * O preço não está aqui de propósito: a dona pode mudá-lo, então ele sempre vem da API.
 * Quando a API responde, o nome e o resumo dela também valem mais do que estes.
 * Em inglês, os textos ficam em toursEnglish.ts: a dona só escreve em português.
 */
import type { SiteLanguage } from "../lib/language.ts";
import { ENGLISH_TOURS } from "./toursEnglish.ts";

export type TourContent = {
  slug: string;
  shortName: string; // para o calendário da agenda, onde o nome inteiro não cabe
  name: string;
  summary: string;
  duration: string;
  area: string; // o lugar, curto, para o cartão
  place: { name: string; latitude: number; longitude: number };
  photo: { file: string; alt: string; credit: string };
  // Cartão da página Passeios. "hover" é a foto que aparece com o mouse em cima
  tagline: string;
  idealFor: string;
  cover: string;
  hover: string;
  // Página do passeio
  level: string;
  gallery: string[];
  about: string[];
  schedule: { after: number; title: string; text: string }[]; // minutos depois da saída
  bring: string;
  meeting: { place: string; text: string };
};

export const SAO_JORGE = { name: "Vila de São Jorge", latitude: -14.17, longitude: -47.82 };

export const TOURS: TourContent[] = [
  {
    slug: "observacao",
    shortName: "Observação",
    name: "Observação guiada no cerrado",
    summary:
      "Constelações, planetas e a Via Láctea a olho nu e no telescópio, com uma guia astrônoma.",
    duration: "2h30",
    area: "Alto Paraíso de Goiás",
    place: { name: "Alto Paraíso de Goiás", latitude: -14.1325, longitude: -47.5103 },
    photo: {
      file: "via-lactea",
      alt: "A Via Láctea atravessando o céu sobre um morro da Chapada dos Veadeiros",
      credit: "Renata Rocha, CC BY-SA 4.0, via Wikimedia Commons",
    },
    tagline: "Aprenda a se achar no céu, com guia e telescópio.",
    idealFor: "Primeira vez olhando estrelas",
    cover: "grupo-estrelas",
    hover: "ceu-estrada",
    level: "Iniciante",
    gallery: ["grupo-estrelas", "via-lactea", "lua-cheia", "ceu-estrada"],
    about: [
      "Você chega sem saber nada e sai apontando constelações. Começamos a olho nu, para os olhos se acostumarem ao escuro, e depois vamos ao telescópio.",
      "Cada noite é diferente: tem dia de planeta, dia de Lua e dia de Via Láctea inteira. O guia monta a conversa com o que o céu mostrar.",
    ],
    schedule: [
      {
        after: 0,
        title: "Encontro e apresentação",
        text: "O grupo se conhece e recebe um chá quente.",
      },
      {
        after: 20,
        title: "O céu a olho nu",
        text: "Constelações, planetas e a Via Láctea, quando a Lua deixa.",
      },
      {
        after: 60,
        title: "Hora do telescópio",
        text: "Cada pessoa olha com calma, uma de cada vez.",
      },
      {
        after: 120,
        title: "Histórias e fotos",
        text: "Perguntas, curiosidades e a foto do grupo sob as estrelas.",
      },
      { after: 150, title: "Fim do passeio", text: "Voltamos juntos ao ponto de encontro." },
    ],
    bring: "Casaco, lanterna com luz vermelha e repelente.",
    meeting: {
      place: "Centro de Alto Paraíso de Goiás",
      text: "Chegue 10 minutos antes.",
    },
  },
  {
    slug: "astrofoto",
    shortName: "Astrofoto",
    name: "Astrofotografia da Via Láctea",
    summary: "Aprenda a fotografar o céu com tripé e câmera. Pequeno grupo, longa exposição.",
    duration: "4h",
    area: "Parque Nacional",
    place: {
      name: "Parque Nacional da Chapada dos Veadeiros",
      latitude: -14.16,
      longitude: -47.79,
    },
    photo: {
      file: "ceu-parque",
      alt: "A Via Láctea e muitas estrelas atrás de uma árvore no Parque Nacional da Chapada dos Veadeiros",
      credit: "Junio Antunes, CC BY-SA 4.0, via Wikimedia Commons",
    },
    tagline: "Volte para casa com a sua foto da Via Láctea.",
    idealFor: "Quem já usa câmera no modo manual",
    cover: "luz-vermelha",
    hover: "tripe-via-lactea",
    level: "Intermediário",
    gallery: ["luz-vermelha", "ceu-parque", "via-lactea-parque", "tripe-via-lactea"],
    about: [
      "Um grupo de no máximo seis pessoas, longe das luzes da cidade. A guia ajuda cada um com foco, tempo de exposição e enquadramento.",
      "Dá tempo de errar, ajustar e tentar de novo. No fim, mostramos como tratar a imagem no celular ou no computador.",
    ],
    schedule: [
      {
        after: 0,
        title: "Encontro e ajustes",
        text: "Conferimos câmera, lente e tripé antes de escurecer de vez.",
      },
      {
        after: 30,
        title: "Primeiras fotos",
        text: "Foco nas estrelas e tempo de exposição, passo a passo.",
      },
      {
        after: 90,
        title: "Via Láctea e paisagem",
        text: "Composição com árvores, pedras e silhuetas.",
      },
      { after: 150, title: "Pausa quente", text: "Café, chá e uma olhada nas fotos do grupo." },
      { after: 180, title: "Luz pintada", text: "Lanternas para iluminar a cena durante a foto." },
      { after: 240, title: "Fim do passeio", text: "Voltamos juntos ao ponto de encontro." },
    ],
    bring: "Câmera com modo manual, tripé e casaco.",
    meeting: {
      place: "Entrada do Parque Nacional, em São Jorge",
      text: "Chegue 15 minutos antes.",
    },
  },
  {
    slug: "familia",
    shortName: "Família",
    name: "Noite das constelações em família",
    summary: "Histórias do céu indígena e mitologia, pensadas para crianças a partir de 6 anos.",
    duration: "2h",
    area: "Vila de São Jorge",
    place: SAO_JORGE,
    photo: {
      file: "ceu-sao-jorge",
      alt: "A Via Láctea acima das árvores na Vila de São Jorge",
      credit: "Wmrocha, CC BY-SA 4.0, via Wikimedia Commons",
    },
    tagline: "Histórias do céu para crianças e adultos ouvirem juntos.",
    idealFor: "Famílias com crianças a partir de 6 anos",
    cover: "silhuetas",
    hover: "violao",
    level: "Todas as idades",
    gallery: ["silhuetas", "ceu-sao-jorge", "fogueira-serra", "violao"],
    about: [
      "Deitados na canga, a gente liga os pontos e conta as histórias: a mitologia grega e também o que povos indígenas enxergam no mesmo céu.",
      "É mais curto e começa mais cedo, no ritmo das crianças. Elas podem perguntar tudo, e perguntam mesmo.",
    ],
    schedule: [
      { after: 0, title: "Encontro na vila", text: "Cada criança escolhe a sua estrela da noite." },
      {
        after: 15,
        title: "Histórias do céu",
        text: "Constelações contadas em roda, com participação de todos.",
      },
      {
        after: 60,
        title: "A Lua e os planetas",
        text: "Uma olhada no telescópio, com banquinho para os menores.",
      },
      { after: 100, title: "Lanche e perguntas", text: "Chá quente e a famosa rodada de porquês." },
      { after: 120, title: "Fim do passeio", text: "Voltamos juntos ao ponto de encontro." },
    ],
    bring: "Casaco e uma canga para deitar.",
    meeting: {
      place: "Praça da Vila de São Jorge",
      text: "Chegue 10 minutos antes.",
    },
  },
];

function inEnglish(tour: TourContent): TourContent {
  const { placeName, photoAlt, schedule, ...texts } = ENGLISH_TOURS[tour.slug];
  return {
    ...tour,
    ...texts,
    place: { ...tour.place, name: placeName },
    photo: { ...tour.photo, alt: photoAlt },
    schedule: tour.schedule.map(({ after }, i) => ({ after, ...schedule[i] })),
  };
}

const TOURS_IN: Record<SiteLanguage, TourContent[]> = { pt: TOURS, en: TOURS.map(inEnglish) };
export const toursIn = (language: SiteLanguage) => TOURS_IN[language];
