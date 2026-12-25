// Os lugares dos passeios, na página Passeios. As coordenadas (para a nota do céu) estão em tours.ts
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
