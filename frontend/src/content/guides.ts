/* OS GUIAS: textos, fotos e o desenho da constelação de cada um. Todas as pessoas são inventadas. */

import type { SiteLanguage } from "../lib/language";

export const SKILLS = [
  "Diversão",
  "Aventura",
  "Astronomia",
  "Fotografia",
  "Cuidado",
  "Orientação",
] as const;

type Line = [x: number, y: number][];

export type Guide = {
  id: string;
  face: string;
  name: string; // igual ao do banco: é por ele que achamos a próxima saída
  role: string;
  title: string;
  style: string;
  look: "serpent" | "pegasus" | "centaur";
  constellation: Line[];
  photos: { closed: Photo; open: Photo };
  about: string;
  extra: { label: string; text: string };
  skills: number[]; // de 0 a 10, na ordem de SKILLS
  tour?: string;
};
type Photo = { file: string; width: number; height: number };

export const GUIDES: Guide[] = [
  {
    id: "caio",
    face: "rosto-caio",
    name: "Caio Reis",
    role: "Guia de observação",
    title: "Serpente do Espaço",
    style: "O engraçado que se perde",
    look: "serpent",
    constellation: [
      [
        [30, 14],
        [39, 9],
        [41, 20],
        [30, 14],
      ],
      [
        [41, 20],
        [36, 31],
        [45, 41],
        [40, 53],
        [52, 61],
        [63, 58],
        [71, 69],
        [66, 83],
        [53, 89],
      ],
    ],
    photos: {
      closed: { file: "guia-caio-perdido", width: 1160, height: 1160 },
      open: { file: "guia-caio-animado", width: 880, height: 1200 },
    },
    about:
      "Caio faz todo mundo rir. Às vezes se perde no meio da explicação, e é aí que o passeio fica ainda mais divertido.",
    extra: { label: "Frase favorita", text: "“Calma, eu sei onde fica o norte. Acho.”" },
    skills: [10, 7, 7, 5, 8, 3],
    tour: "observacao",
  },
  {
    id: "marina",
    face: "rosto-marina",
    name: "Marina Lopes",
    role: "Fundadora e astrônoma",
    title: "Cavaleira de\u00a0Pégaso",
    style: "A exploradora curiosa",
    look: "pegasus",
    constellation: [
      [
        [36, 70],
        [38, 40],
        [70, 38],
        [71, 70],
        [36, 70],
      ],
      [
        [36, 70],
        [24, 77],
        [14, 71],
        [8, 57],
      ],
      [
        [38, 40],
        [27, 29],
        [15, 22],
      ],
      [
        [38, 40],
        [24, 43],
        [12, 38],
      ],
    ],
    photos: {
      closed: { file: "guia-marina-curiosa", width: 1160, height: 985 },
      open: { file: "guia-marina-animada", width: 740, height: 985 },
    },
    about:
      "Marina quer ver de perto tudo o que existe. Conhece cada trilha e sempre acha um lugar novo para olhar o céu.",
    extra: { label: "Curiosidade", text: "É fã de anime, e o favorito é Naruto." },
    skills: [7, 10, 10, 6, 6, 9],
  },
  {
    id: "bia",
    face: "rosto-bia",
    name: "Bia Santos",
    role: "Guia de observação",
    title: "Guerreira de\u00a0Centauro",
    style: "A mãezona do grupo",
    look: "centaur",
    constellation: [
      [
        [18, 88],
        [38, 66],
        [29, 50],
        [46, 44],
        [40, 27],
        [52, 22],
        [60, 40],
        [46, 44],
      ],
      [
        [38, 66],
        [60, 61],
        [76, 47],
        [87, 58],
        [81, 76],
      ],
      [
        [60, 61],
        [60, 40],
      ],
      [
        [30, 86],
        [38, 66],
      ],
    ],
    photos: {
      closed: { file: "guia-bia-tranquila", width: 670, height: 710 },
      open: { file: "guia-bia-animada", width: 670, height: 720 },
    },
    about:
      "Bia é madura, calma e cuida de todo mundo. Com ela ninguém passa frio, fome ou fica para trás.",
    extra: { label: "Pergunta de sempre", text: "“Trouxe casaco? Então leva o meu.”" },
    skills: [6, 6, 8, 9, 10, 9],
    tour: "astrofoto",
  },
];

export const SKILLS_IN: Record<SiteLanguage, readonly string[]> = {
  pt: SKILLS,
  en: ["Fun", "Adventure", "Astronomy", "Photography", "Care", "Orientation"],
};

type GuideTexts = Pick<Guide, "role" | "title" | "style" | "about" | "extra">;
const ENGLISH: Record<string, GuideTexts> = {
  caio: {
    role: "Stargazing guide",
    title: "Serpent of Space",
    style: "The funny one who gets lost",
    about:
      "Caio makes everyone laugh. Sometimes he gets lost halfway through an explanation, and that is when the tour gets even more fun.",
    extra: { label: "Favorite line", text: "“Relax, I know where north is. I think.”" },
  },
  marina: {
    role: "Founder and astronomer",
    title: "Knight of\u00a0Pegasus",
    style: "The curious explorer",
    about:
      "Marina wants to see everything up close. She knows every trail and always finds a new spot to watch the sky.",
    extra: { label: "Fun fact", text: "She is an anime fan, and her favorite is Naruto." },
  },
  bia: {
    role: "Stargazing guide",
    title: "Warrior of\u00a0Centaurus",
    style: "The mother of the group",
    about:
      "Bia is mature, calm and looks after everyone. With her, nobody gets cold, goes hungry or is left behind.",
    extra: {
      label: "The question she always asks",
      text: "“Did you bring a coat? Then take mine.”",
    },
  },
};

const GUIDES_IN: Record<SiteLanguage, Guide[]> = {
  pt: GUIDES,
  en: GUIDES.map((guide) => ({ ...guide, ...ENGLISH[guide.id] })),
};
export const guidesIn = (language: SiteLanguage) => GUIDES_IN[language];

export const findGuide = (name?: string, language: SiteLanguage = "pt") =>
  guidesIn(language).find((guide) => guide.name === name);
