/*
 * PARA ONDE CADA LINK LEVA
 * As páginas que ainda não existem aqui abrem na demonstração. Quando uma fica pronta,
 * basta trocar o endereço dela neste arquivo.
 */
export const DEMO = "https://trilha-celeste.vercel.app";

export const LINKS = {
  home: "/trilha-celeste",
  explore: "/",
  tours: `${DEMO}/#/passeios`,
  about: `${DEMO}/#/sobre`,
  contact: `${DEMO}/#/sobre#contato`,
  account: `${DEMO}/#/cliente`,
  forecast: `${DEMO}/#/explorar/local`,
  planets: `${DEMO}/#/explorar#planetas`,
  tour: (slug: string) => `${DEMO}/#/passeio/${slug}`,
  code: "https://github.com/rejuno/cosmicflow",
};
