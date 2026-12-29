import { inTwoLanguages } from "../lib/language";

// Depoimentos inventados: a agência é fictícia
const PORTUGUESE = [
  {
    text: "Escolhemos a noite pela nota e foi a mais estrelada da viagem. A guia mostrou Saturno no telescópio.",
    author: "Lívia, de Brasília",
  },
  {
    text: "Choveu na data marcada, e a agência remarcou antes de a gente sair do hotel. Só confirmei pelo celular.",
    author: "Rafael, de Goiânia",
  },
  {
    text: "As crianças adoraram as histórias das constelações. Levem casaco, esfria muito.",
    author: "Helena, de São Paulo",
  },
  {
    text: "Saí com a minha primeira foto da Via Láctea. O grupo pequeno fez toda a diferença.",
    author: "Otávio, de Uberlândia",
  },
  {
    text: "Nunca tinha visto o céu sem luz de cidade. Fiquei dez minutos sem falar nada.",
    author: "Nádia, de Anápolis",
  },
  {
    text: "O aviso de céu fechado chegou dois dias antes. Deu tempo de trocar sem estresse.",
    author: "Igor, de Palmas",
  },
  {
    text: "Meu pai tem 74 anos e foi no ritmo dele. Cadeira, cobertor e chocolate quente.",
    author: "Clara, de Belo Horizonte",
  },
  {
    text: "Vim pela cachoeira e voltei falando de Júpiter. Já marquei de novo.",
    author: "Teo, de Cuiabá",
  },
];

const ENGLISH = [
  {
    text: "We picked the night by its score and it was the starriest of the trip. Our guide showed us Saturn through the telescope.",
    author: "Lívia, from Brasília",
  },
  {
    text: "It rained on our date, and the agency rescheduled before we even left the hotel. I just confirmed by e-mail.",
    author: "Rafael, from Goiânia",
  },
  {
    text: "The children loved the constellation stories. Bring a coat, it gets really cold.",
    author: "Helena, from São Paulo",
  },
  {
    text: "I left with my first photo of the Milky Way. The small group made all the difference.",
    author: "Otávio, from Uberlândia",
  },
  {
    text: "I had never seen the sky without city lights. I went ten minutes without saying a word.",
    author: "Nádia, from Anápolis",
  },
  {
    text: "The cloudy sky warning came two days ahead. Plenty of time to switch without stress.",
    author: "Igor, from Palmas",
  },
  {
    text: "My father is 74 and went at his own pace. Chair, blanket and hot chocolate.",
    author: "Clara, from Belo Horizonte",
  },
  {
    text: "I came for the waterfalls and went home talking about Jupiter. I have already booked again.",
    author: "Teo, from Cuiabá",
  },
];

export const TESTIMONIALS = inTwoLanguages({ pt: PORTUGUESE, en: ENGLISH });
