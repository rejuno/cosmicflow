/*
 * O RECADO PELO WHATSAPP: só abre a conversa com o texto pronto. Quem envia é a pessoa.
 * phone vazio: o WhatsApp pergunta para quem mandar.
 */
export const MESSAGE_SIZE = 400;

export function whatsappLink(phone: string, text: string): string {
  const digits = phone.replace(/\D/g, "");
  // (62) 99999-0000 não tem o código do Brasil. +351 912 345 678 já veio com o do país
  const number =
    digits && !phone.trim().startsWith("+") && digits.length <= 11 ? `55${digits}` : digits;
  return `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

type Facts = { guide: string; tour: string; hour: string; meeting: string };

export const TEMPLATES = [
  {
    id: "confirmed",
    label: "Passeio confirmado",
    write: ({ guide, tour, hour, meeting }: Facts) =>
      `Oi! Aqui é ${guide}, da Trilha Celeste. O passeio ${tour} está confirmado e começa às ${hour}. Ponto de encontro: ${meeting} Até já!`,
  },
  {
    id: "late",
    label: "Vamos atrasar",
    write: ({ guide, tour, hour }: Facts) =>
      `Oi! Aqui é ${guide}, da Trilha Celeste. O passeio ${tour}, das ${hour}, vai atrasar uns 20 minutos. Desculpe a espera, e venha com calma.`,
  },
  {
    id: "cold",
    label: "Leve agasalho",
    write: ({ guide, hour }: Facts) =>
      `Oi! Aqui é ${guide}, da Trilha Celeste. A noite vai ser fria: traga agasalho, sapato fechado e água. Nosso encontro é às ${hour}.`,
  },
  { id: "blank", label: "Escrever do zero", write: () => "" },
] as const;
