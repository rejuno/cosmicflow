import { inTwoLanguages } from "../../lib/language";

export const NOT_FOUND = inTwoLanguages({
  pt: {
    meta: {
      title: "Página não encontrada · Trilha Celeste",
      description: "Esta página não existe.",
    },
    title: "Perdido *no espaço*",
    message: "Esta página não existe ou mudou de órbita.",
    back: "Voltar ao início",
    tours: "Ver os passeios",
  },
  en: {
    meta: { title: "Page not found · Trilha Celeste", description: "This page does not exist." },
    title: "Lost *in space*",
    message: "This page does not exist or has changed orbit.",
    back: "Back to home",
    tours: "See the tours",
  },
});
