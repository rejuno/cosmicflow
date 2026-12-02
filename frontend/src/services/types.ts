/*
 * FORMATO DAS RESPOSTAS DO BACKEND
 * Um lugar só para descrever o que cada rota devolve.
 * Se o backend mudar uma resposta, o TypeScript aponta todos os componentes afetados.
 */

export type Language = "pt" | "en" | "es" | "ja";

// GET /api/apod
export type Apod = {
  date: string;
  title: string;
  explanation: string;
  url?: string;
  media_type?: "image" | "video";
};

// GET /api/moon
export type MoonPhase = {
  moon_phase: string;
  illumination: number;
  phase: number;
};

// GET /api/astronaut
export type Astronaut = {
  id: string;
  name: string;
  profile_image: string;
  image_credit_url: string;
};

// GET /api/sky
export type SkyChart = {
  imageUrl: string | null;
};
