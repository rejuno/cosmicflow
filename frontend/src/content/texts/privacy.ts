/*
 * A PÁGINA DE PRIVACIDADE. Os prazos são os de backend/src/domain/privacy.ts: mudou lá, mude aqui.
 * Mudou o que guardamos ou quem recebe? Mude também a data.
 */
import { inTwoLanguages } from "../../lib/language";

type Item = { name: string; text: string };

export const PRIVACY = inTwoLanguages({
  pt: {
    meta: {
      title: "Privacidade · Trilha Celeste",
      description:
        "O que guardamos sobre você, para quê, por quanto tempo, e como baixar ou apagar tudo.",
    },
    title: "Seus dados são *seus*",
    intro:
      "Guardamos só o que o passeio precisa. Não vendemos nada, não mostramos anúncios e não seguimos você pela internet.",
    updated: "Atualizada em 28 de dezembro de 2026",
    fictional: {
      title: "Antes de tudo: a agência é fictícia",
      text: "A Trilha Celeste é um projeto de portfólio. O sistema funciona de verdade, então o que você escrever fica guardado de verdade. Para testar, use a demonstração ou dados inventados.",
    },
    keep: {
      title: "O que guardamos",
      items: [
        {
          name: "Nome, e-mail, telefone, nascimento e cidade",
          text: "Para a reserva, para falar com você e para saber que a conta é de um adulto. Ficam enquanto a conta existir.",
        },
        {
          name: "Contato de emergência",
          text: "Só para uma emergência no passeio. Avise a pessoa. Você pode retirar quando quiser.",
        },
        {
          name: "Nomes de quem vai e o recado para o guia",
          text: "Para o guia receber o grupo. São apagados 6 meses depois do passeio.",
        },
        {
          name: "Reservas e pagamentos",
          text: "Data, valor e forma. O pagamento é no local, e não pedimos dados de cartão. Ficam no caixa da agência, mesmo depois de a conta ser apagada, mas sem dizer de quem eram.",
        },
        {
          name: "Mensagens da agência",
          text: "Só o tipo e a data de cada aviso. São apagados depois de 1 ano.",
        },
        {
          name: "Navegadores em que você entrou",
          text: "Para manter você conectado, por até 7 dias sem uso. Não guardamos o seu IP no banco de dados.",
        },
      ] as Item[],
    },
    never: {
      title: "O que nunca fica guardado",
      text: "A sua senha: temos só um código feito a partir dela, que não dá para desfazer. A sua localização: ela só é pedida se você clicar, serve para desenhar o mapa do céu e é esquecida.",
    },
    who: {
      title: "Quem mais vê",
      items: [
        {
          name: "A equipe da agência",
          text: "A dona vê as reservas e os clientes. O guia vê só os grupos dele, e os telefones somem da tela depois do passeio.",
        },
        {
          name: "Quem hospeda o site",
          text: "Vercel (site), Render (servidor) e Neon (banco de dados). Os computadores ficam nos Estados Unidos.",
        },
        {
          name: "Quem entrega fotos e letras",
          text: "NASA, Wikimedia, AstronomyAPI e Google Fonts recebem o seu IP quando o navegador busca uma imagem ou uma fonte. A AstronomyAPI recebe também a localização, só se você pedir o mapa.",
        },
      ] as Item[],
    },
    cookies: {
      title: "Cookies",
      text: "Usamos só os necessários: um para manter você conectado e um para a demonstração. O navegador também lembra coisas simples, como a lista do que levar. Por isso não há aviso de cookies: não existe nenhum opcional.",
    },
    rights: {
      title: "O que você pode fazer",
      text: "A lei brasileira (LGPD) garante estes direitos, e você não precisa pedir a ninguém. Em Meus dados, você:",
      items: [
        "vê e corrige o que escreveu;",
        "baixa um arquivo com tudo o que temos sobre você;",
        "apaga a conta, na hora.",
      ],
      signIn: "Abrir Meus dados",
      other:
        "Ficou alguma dúvida, ou quer mudar o e-mail da conta? Fale com Renata, que fez e cuida do projeto,",
      channel: "pelo LinkedIn",
    },
  },
  en: {
    meta: {
      title: "Privacy · Trilha Celeste",
      description:
        "What we keep about you, what for, for how long, and how to download or erase it all.",
    },
    title: "Your data is *yours*",
    intro:
      "We only keep what the tour needs. We sell nothing, show no ads and do not follow you around the internet.",
    updated: "Updated on December 28, 2026",
    fictional: {
      title: "First of all: the agency is fictional",
      text: "Trilha Celeste is a portfolio project. The system really works, so whatever you type is really stored. To try it out, use the demo or made-up data.",
    },
    keep: {
      title: "What we keep",
      items: [
        {
          name: "Name, email, phone, date of birth and city",
          text: "For the booking, to talk to you and to know the account belongs to an adult. Kept while the account exists.",
        },
        {
          name: "Emergency contact",
          text: "Only for an emergency during the tour. Please tell the person. You can remove it at any time.",
        },
        {
          name: "Names of who is coming and the note to the guide",
          text: "So the guide can welcome the group. Erased 6 months after the tour.",
        },
        {
          name: "Bookings and payments",
          text: "Date, amount and method. You pay on site, and we never ask for card details. They stay in the agency's books even after the account is erased, without saying whose they were.",
        },
        {
          name: "Messages from the agency",
          text: "Only the kind and the date of each one. Erased after 1 year.",
        },
        {
          name: "Browsers you signed in with",
          text: "To keep you signed in, for up to 7 days without use. We do not store your IP address in the database.",
        },
      ],
    },
    never: {
      title: "What is never stored",
      text: "Your password: we only have a code made from it, which cannot be undone. Your location: it is only requested if you click, is used to draw the star map and is then forgotten.",
    },
    who: {
      title: "Who else sees it",
      items: [
        {
          name: "The agency team",
          text: "The owner sees bookings and customers. The guide sees only their own groups, and phone numbers leave the screen after the tour.",
        },
        {
          name: "Who hosts the site",
          text: "Vercel (site), Render (server) and Neon (database). The computers are in the United States.",
        },
        {
          name: "Who delivers photos and fonts",
          text: "NASA, Wikimedia, AstronomyAPI and Google Fonts receive your IP address when the browser fetches an image or a font. AstronomyAPI also receives your location, only if you ask for the map.",
        },
      ],
    },
    cookies: {
      title: "Cookies",
      text: "We only use the necessary ones: one to keep you signed in and one for the demo. The browser also remembers simple things, such as your packing list. That is why there is no cookie banner: none of them is optional.",
    },
    rights: {
      title: "What you can do",
      text: "Brazilian law (LGPD) guarantees these rights, and you do not need to ask anyone. In Meus dados (in Portuguese), you can:",
      items: [
        "see and correct what you typed;",
        "download a file with everything we have about you;",
        "erase your account, right away.",
      ],
      signIn: "Open Meus dados",
      other:
        "Any questions, or want to change the account email? Talk to Renata, who made and looks after the project,",
      channel: "on LinkedIn",
    },
  },
});
