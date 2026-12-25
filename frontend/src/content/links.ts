/*
 * PARA ONDE CADA LINK LEVA
 * As páginas que ainda não existem aqui abrem na demonstração. Quando uma fica pronta,
 * basta trocar o endereço dela neste arquivo.
 */
export const DEMO = "https://trilha-celeste.vercel.app";

export const LINKS = {
  home: "/trilha-celeste",
  explore: "/",
  tours: "/trilha-celeste/passeios",
  about: `${DEMO}/#/sobre`,
  contact: `${DEMO}/#/sobre#contato`,
  questions: `${DEMO}/#/sobre#perguntas`,
  account: `${DEMO}/#/cliente`,
  office: `${DEMO}/#/painel`,
  backstage: `${DEMO}/#/bastidores`,
  forecast: `${DEMO}/#/explorar/local`,
  planets: `${DEMO}/#/explorar#planetas`,
  tour: (slug: string) => `${DEMO}/#/passeio/${slug}`,
  code: "https://github.com/rejuno/cosmicflow",
};
