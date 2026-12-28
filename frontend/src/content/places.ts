// Os lugares dos passeios, na página Passeios. As coordenadas (para a nota do céu) estão em tours.ts
import type { SiteLanguage } from "../lib/language";
import { TOURS } from "./tours";

export type PlaceContent = {
  name: string;
  tour: string;
  text: string;
  photo: string;
  facts: [string, string][];
};

export const PLACES: PlaceContent[] = [
  {
    name: "Alto Paraíso",
    tour: "observacao",
    text: "A cidade que é referência em observação de estrelas na Chapada dos Veadeiros.",
    photo: "via-lactea",
    facts: [
      ["Altitude", "1.230 m"],
      ["De Brasília", "230 km"],
    ],
  },
  {
    name: "Parque Nacional",
    tour: "astrofoto",
    text: "Longe das luzes da cidade, é o cenário da nossa noite de astrofotografia.",
    photo: "ceu-parque",
    facts: [
      ["Área", "240 mil ha"],
      ["De Alto Paraíso", "37 km"],
    ],
  },
  {
    name: "São Jorge",
    tour: "familia",
    text: "A vila na porta do Parque Nacional: fogueira, rua de terra e o céu inteiro por cima.",
    photo: "ceu-sao-jorge",
    facts: [
      ["Altitude", "1.000 m"],
      ["De Alto Paraíso", "37 km"],
    ],
  },
];

const ENGLISH: Pick<PlaceContent, "name" | "text" | "facts">[] = [
  {
    name: "Alto Paraíso",
    text: "The town that is a reference for stargazing in Chapada dos Veadeiros.",
    facts: [
      ["Altitude", "1,230 m"],
      ["From Brasília", "230 km"],
    ],
  },
  {
    name: "National Park",
    text: "Far from the city lights, it is the setting of our astrophotography night.",
    facts: [
      ["Area", "240,000 ha"],
      ["From Alto Paraíso", "37 km"],
    ],
  },
  {
    name: "São Jorge",
    text: "The village at the door of the National Park: campfires, dirt roads and the whole sky above.",
    facts: [
      ["Altitude", "1,000 m"],
      ["From Alto Paraíso", "37 km"],
    ],
  },
];
const PLACES_IN: Record<SiteLanguage, PlaceContent[]> = {
  pt: PLACES,
  en: PLACES.map((place, i) => ({ ...place, ...ENGLISH[i] })),
};
export const placesIn = (language: SiteLanguage) => PLACES_IN[language];

// O lugar da nota do céu
export const coordinatesOf = ({ tour }: PlaceContent) =>
  TOURS.find(({ slug }) => slug === tour)!.place;
