/*
 * O QUE VAI PRONTO NA PÁGINA sobre cada passeio: o Google e quem abre com o servidor dormindo já leem.
 * O preço não está aqui de propósito: a dona pode mudá-lo, então ele sempre vem da API.
 * Quando a API responde, o nome e o resumo dela também valem mais do que estes.
 */
export type TourContent = {
  slug: string;
  name: string;
  summary: string;
  duration: string;
  place: { name: string; latitude: number; longitude: number };
  photo: { file: string; alt: string; credit: string };
  // Cartão da página Passeios. "hover" é a foto que aparece com o mouse em cima
  tagline: string;
  idealFor: string;
  cover: string;
  hover: string;
};

export const SAO_JORGE = { name: "Vila de São Jorge", latitude: -14.17, longitude: -47.82 };

export const TOURS: TourContent[] = [
  {
    slug: "observacao",
    name: "Observação guiada no cerrado",
    summary:
      "Constelações, planetas e a Via Láctea a olho nu e no telescópio, com uma guia astrônoma.",
    duration: "2h30",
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
  },
  {
    slug: "astrofoto",
    name: "Astrofotografia da Via Láctea",
    summary: "Aprenda a fotografar o céu com tripé e câmera. Pequeno grupo, longa exposição.",
    duration: "4h",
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
  },
  {
    slug: "familia",
    name: "Noite das constelações em família",
    summary: "Histórias do céu indígena e mitologia, pensadas para crianças a partir de 6 anos.",
    duration: "2h",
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
  },
];
