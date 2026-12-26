/*
 * OS DADOS DE EXEMPLO: lugares, equipe e passeios. Todas as pessoas são inventadas.
 * A agência principal e as cópias de demonstração nascem daqui.
 */
export const PLACES = [
  {
    slug: "alto-paraiso",
    name: "Alto Paraíso de Goiás",
    city: "Alto Paraíso de Goiás, GO",
    latitude: -14.1325,
    longitude: -47.5103,
  },
  {
    slug: "sao-jorge",
    name: "Vila de São Jorge",
    city: "Alto Paraíso de Goiás, GO",
    latitude: -14.17,
    longitude: -47.82,
  },
  {
    slug: "parque-nacional",
    name: "Parque Nacional da Chapada dos Veadeiros",
    city: "Alto Paraíso de Goiás, GO",
    latitude: -14.16,
    longitude: -47.79,
  },
];

export const TEAM = [
  {
    name: "Marina Lopes",
    email: "marina@trilhaceleste.example",
    phone: "(62) 99999-0002",
    role: "owner" as const,
  },
  {
    name: "Caio Reis",
    email: "caio@trilhaceleste.example",
    phone: "(62) 99999-0003",
    role: "guide" as const,
  },
  {
    name: "Bia Santos",
    email: "bia@trilhaceleste.example",
    phone: "(62) 99999-0004",
    role: "guide" as const,
  },
];

export const TOURS = [
  {
    slug: "observacao",
    place: "alto-paraiso",
    name: "Observação guiada no cerrado",
    summary:
      "Constelações, planetas e a Via Láctea a olho nu e no telescópio, com uma guia astrônoma.",
    priceCents: 18000,
    defaultSeats: 10,
    durationMinutes: 150,
  },
  {
    slug: "astrofoto",
    place: "parque-nacional",
    name: "Astrofotografia da Via Láctea",
    summary: "Aprenda a fotografar o céu com tripé e câmera. Pequeno grupo, longa exposição.",
    priceCents: 26000,
    defaultSeats: 6,
    durationMinutes: 240,
  },
  {
    slug: "familia",
    place: "sao-jorge",
    name: "Noite das constelações em família",
    summary: "Histórias do céu indígena e mitologia, pensadas para crianças a partir de 6 anos.",
    priceCents: 12000,
    defaultSeats: 12,
    durationMinutes: 120,
  },
];

// Só existe nas cópias de demonstração. Domínio .example: nenhum e-mail chega a alguém
export const CUSTOMER = {
  name: "Ana Souza",
  email: "ana@trilhaceleste.example",
  phone: "(61) 99999-0001",
  role: "customer" as const,
};

// Quem já reservou na demonstração, para a dona e o guia encontrarem noites com gente
export const OTHER_CUSTOMERS = [
  ["Bruno Martins", "bruno"],
  ["Carla Nunes", "carla"],
  ["Diego Prado", "diego"],
  ["Elisa Rocha", "elisa"],
  ["Fábio Teles", "fabio"],
  ["Gabi Moura", "gabi"],
].map(([name = "", first = ""], i) => ({
  name,
  email: `${first}@trilhaceleste.example`,
  phone: `(61) 99999-001${i}`,
  role: "customer" as const,
}));

// Quem o visitante vira em cada botão da demonstração
export const DEMO_PEOPLE = {
  customer: CUSTOMER.email,
  guide: "caio@trilhaceleste.example",
  owner: "marina@trilhaceleste.example",
};

// Um e-mail só pode ter uma conta no sistema inteiro, então cada cópia tem os seus:
// marina@… na principal, marina.1a2b3c4d@… em uma demonstração
export function sampleEmail(email: string, copy: string | null): string {
  return copy === null ? email : email.replace("@", `.${copy.slice(0, 8)}@`);
}
