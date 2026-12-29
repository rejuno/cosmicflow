/*
 * FOTOS DO SITE, com o crédito de cada uma.
 * As do Freepik ficam em outra pasta, fora do Git: veja licensedPhotos.ts.
 */
import type { SiteLanguage } from "../lib/language";
import { LICENSED_PHOTOS } from "./licensedPhotos";
import { ENGLISH_PHOTOS } from "./photosEnglish";

export function photoUrl(file: string, size: "full" | "mini" = "full"): string {
  const base = LICENSED_PHOTOS.has(file) ? "/agency/licensed" : "/agency/img";
  return size === "mini" ? `${base}/mini/${file}.webp` : `${base}/${file}.webp`;
}

// Fotos dos passeios que têm também uma versão de 720 pixels, para o celular, com a largura da grande
const MID: Record<string, number> = {
  "via-lactea": 960,
  "ceu-parque": 1280,
  "ceu-sao-jorge": 1280,
};

// O navegador escolhe a menor que ainda fica nítida
export function photoSizes(file: string): string | undefined {
  const width = MID[file];
  return width ? `/agency/img/mid/${file}.webp 720w, ${photoUrl(file)} ${width}w` : undefined;
}

export type GalleryPhoto = {
  file: string;
  title: string;
  alt: string;
  credit: string;
  width: number;
  height: number;
};

export function findPhoto(file: string, language: SiteLanguage = "pt"): GalleryPhoto {
  const photo = galleryIn(language).find((item) => item.file === file);
  if (!photo) throw new Error(`Foto fora da lista: ${file}`);
  return photo;
}

// Ordem de propósito: uma paisagem, duas com pessoas, e assim por diante
export const GALLERY: GalleryPhoto[] = [
  {
    file: "via-lactea",
    title: "A Via Láctea sobre o cerrado",
    alt: "A Via Láctea atravessando o céu sobre um morro, com uma árvore iluminada",
    credit: "Renata Rocha, CC BY-SA 4.0, via Wikimedia Commons",
    width: 960,
    height: 641,
  },
  {
    file: "casal-fogueira",
    title: "Noite de acampamento",
    alt: "Um casal na porta da barraca, com ukulele e caneca quente, ao lado de uma fogueira",
    credit: "Freepik (imagem ilustrativa)",
    width: 1600,
    height: 1067,
  },
  {
    file: "grupo-estrelas",
    title: "Todo mundo olhando para cima",
    alt: "Grupo com mantas sentado no chão, sob a Via Láctea",
    credit: "Akbar Nemati, Pexels (imagem ilustrativa)",
    width: 1600,
    height: 1066,
  },
  {
    file: "ceu-sao-jorge",
    title: "O céu de São Jorge",
    alt: "A Via Láctea acima das árvores na Vila de São Jorge",
    credit: "Wmrocha, CC BY-SA 4.0, via Wikimedia Commons",
    width: 1280,
    height: 1920,
  },
  {
    file: "selfie-barraca",
    title: "A foto da turma",
    alt: "Amigos sorrindo para uma selfie à luz da fogueira, em frente a uma barraca",
    credit: "Kindel Media, Pexels (imagem ilustrativa)",
    width: 1600,
    height: 902,
  },
  {
    file: "tripe-via-lactea",
    title: "Ajustando a câmera",
    alt: "Três pessoas em volta de um tripé, com a Via Láctea colorida ao fundo",
    credit: "Martin Marthadinata, Pexels (imagem ilustrativa)",
    width: 1600,
    height: 1068,
  },
  {
    file: "glamping",
    title: "Barracas iluminadas",
    alt: "Barracas grandes acesas sobre um deque de madeira, no começo da noite",
    credit: "Freepik (imagem ilustrativa)",
    width: 1480,
    height: 833,
  },
  {
    file: "barraca-lua",
    title: "A Lua em cima da barraca",
    alt: "Duas pessoas em sacos de dormir ao lado de uma barraca acesa, com a Lua brilhando no céu",
    credit: "Freepik (imagem ilustrativa)",
    width: 1100,
    height: 1650,
  },
  {
    file: "violao",
    title: "Violão e fogueira",
    alt: "Três amigos em volta da fogueira, um deles tocando violão",
    credit: "Bertelli Fotografia, Pexels (imagem ilustrativa)",
    width: 1600,
    height: 1066,
  },
  {
    file: "lua-cheia",
    title: "A Lua bem de perto",
    alt: "Lua cheia em preto e branco, com as crateras visíveis",
    credit: "svbvrsv, Pexels (imagem ilustrativa)",
    width: 1100,
    height: 1650,
  },
  {
    file: "astronauta",
    title: "Astronauta por uma noite",
    alt: "Pessoa vestida de astronauta, apoiada em um muro de pedra, sob a Via Láctea",
    credit: "Freepik (imagem ilustrativa)",
    width: 1480,
    height: 985,
  },
  {
    file: "amigos-luzes",
    title: "Roda de música",
    alt: "Amigos sentados em volta do fogo, com ukulele, tambor e varal de luzes",
    credit: "Ivan S, Pexels (imagem ilustrativa)",
    width: 1600,
    height: 1068,
  },
  {
    file: "ceu-parque",
    title: "O céu do Parque Nacional",
    alt: "A Via Láctea e muitas estrelas atrás de uma árvore no Parque Nacional da Chapada dos Veadeiros",
    credit: "Junio Antunes, CC BY-SA 4.0, via Wikimedia Commons",
    width: 1280,
    height: 853,
  },
  {
    file: "silhuetas",
    title: "Família no horizonte",
    alt: "Silhuetas de uma família caminhando sob a Via Láctea",
    credit: "Jaipur Ka Chokra, Pexels (imagem ilustrativa)",
    width: 1600,
    height: 1200,
  },
  {
    file: "fogueira-serra",
    title: "Conversa ao pé da serra",
    alt: "Três pessoas em cadeiras de acampamento perto do fogo, ao pé de uma montanha",
    credit: "Deniz Ozgur, Pexels (imagem ilustrativa)",
    width: 1600,
    height: 1066,
  },
  {
    file: "barracas-serra",
    title: "Luar na serra",
    alt: "Duas barracas no campo sob a Lua, com montanhas ao fundo",
    credit: "Freepik (imagem ilustrativa)",
    width: 1600,
    height: 1067,
  },
  {
    file: "luz-vermelha",
    title: "Fotografando no escuro",
    alt: "Fotógrafos com tripés e lanternas vermelhas sob um céu cheio de estrelas",
    credit: "Amar, Pexels (imagem ilustrativa)",
    width: 1600,
    height: 1066,
  },
  {
    file: "selfie-grupo",
    title: "Sorriso para a câmera",
    alt: "Grupo de amigos fazendo uma selfie ao lado da barraca iluminada",
    credit: "Kindel Media, Pexels (imagem ilustrativa)",
    width: 1600,
    height: 902,
  },
  {
    file: "via-lactea-parque",
    title: "O coração da Via Láctea",
    alt: "O centro da Via Láctea em tons de rosa e roxo",
    credit: "Jairo Valverde, CC BY-SA 4.0, via Wikimedia Commons",
    width: 1280,
    height: 853,
  },
  {
    file: "ceu-estrada",
    title: "Parada na estrada para Alto Paraíso",
    alt: "Pessoas sentadas na estrada olhando o céu cheio de estrelas",
    credit: "Aline Fortuna, CC BY-SA 4.0, via Wikimedia Commons",
    width: 1280,
    height: 853,
  },
  {
    file: "acampamento-luar",
    title: "Acampamento ao luar",
    alt: "Barraca acesa e três pessoas perto do fogo, com a Lua no alto",
    credit: "Mehmet Karaca, Pexels (imagem ilustrativa)",
    width: 1100,
    height: 1956,
  },
  {
    file: "glamping-luzes",
    title: "Luzes de noite",
    alt: "Varal de lâmpadas e tochas acesas na entrada das barracas",
    credit: "Freepik (imagem ilustrativa)",
    width: 1480,
    height: 988,
  },
  {
    file: "duas-silhuetas",
    title: "Parados no tempo",
    alt: "Duas pessoas de costas olhando o céu estrelado",
    credit: "Bert Christiaens, Pexels (imagem ilustrativa)",
    width: 1100,
    height: 1376,
  },
];

function inEnglish(photo: GalleryPhoto): GalleryPhoto {
  const [title, alt] = ENGLISH_PHOTOS[photo.file];
  const credit = photo.credit.replace("imagem ilustrativa", "illustrative image");
  return { ...photo, title, alt, credit };
}

const GALLERY_IN: Record<SiteLanguage, GalleryPhoto[]> = {
  pt: GALLERY,
  en: GALLERY.map(inEnglish),
};
export const galleryIn = (language: SiteLanguage) => GALLERY_IN[language];
