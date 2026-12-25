// O que o Google e as prévias de link leem de cada página da Trilha Celeste
const SITE = "https://cosmicflow-eta.vercel.app";

type Page = { title: string; description: string; image: string };

export const agencyMeta = ({ title, description, image }: Page) => [
  { title },
  { name: "description", content: description },
  { name: "theme-color", content: "#0e0b1f" },
  { property: "og:type", content: "website" },
  { property: "og:locale", content: "pt_BR" },
  { property: "og:title", content: title },
  { property: "og:description", content: description },
  { property: "og:image", content: `${SITE}/agency/img/${image}.webp` },
  // Enquanto o CosmicDay é a página inicial, a Trilha Celeste não aparece no Google
  { name: "robots", content: "noindex" },
];
