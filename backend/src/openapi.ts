/*
 * A DOCUMENTAÇÃO DA API, no formato OpenAPI
 * Sai dos mesmos esquemas que conferem os pedidos: mudou a regra, mudou a documentação.
 */
import { z } from "zod";
import { nightList, nightsQuery, tourList, tourSchema } from "./schemas/catalog.ts";
import {
  codeBody,
  demoBody,
  emailBody,
  emailRequest,
  linkBody,
  me,
  newPasswordBody,
  passwordBody,
  removeTwoFactorBody,
  signInBody,
  signInResult,
  signUpBody,
  twoFactorSetup,
} from "./schemas/account.ts";
import {
  bookingBody,
  bookingDetail,
  bookingList,
  bookingSchema,
  travelersBody,
} from "./schemas/bookings.ts";
import {
  agendaMonth,
  agendaQuery,
  nightBody,
  nightChanged,
  nightDetail,
  nightOptions,
  nightsBody,
  nightsResult,
  officeTour,
  officeTours,
  overview,
  tourBody,
} from "./schemas/agenda.ts";
import {
  attendanceBody,
  bookingsFilter,
  bookingsQuery,
  customersFilter,
  customersQuery,
  deskBookingBody,
  deskBookingDetail,
  deskBookings,
  deskCustomerDetail,
  deskCustomers,
  fieldAttendanceBody,
  paymentBody,
} from "./schemas/desk.ts";
import {
  answered,
  cancelNightBody,
  codeAnswer,
  nightCancelled,
  nightTargets,
  offer,
  offerAnswer,
} from "./schemas/reschedule.ts";
import {
  accessBody,
  activitiesQuery,
  activityList,
  inviteBody,
  team,
  teamMember,
} from "./schemas/team.ts";
import {
  alertEmailBody,
  dailyJob,
  limitBody,
  skyChecked,
  skyOffice,
  watchList,
} from "./schemas/skyWatch.ts";
import { prepBody, reportBody, swapBody } from "./schemas/fieldWork.ts";
import { daysOff, guideHome, nightsDone } from "./schemas/guide.ts";
import { financeQuery, financeResponse } from "./schemas/finance.ts";
import { messageList } from "./schemas/messages.ts";
import { eraseBody, profile, profileBody } from "./schemas/privacy.ts";
import { errorBody, slug } from "./schemas/common.ts";
import { skyScoreParams, skyScoreResult } from "./schemas/skyScore.ts";

function toSchema(schema: z.ZodType, io: "input" | "output" = "output") {
  const json = z.toJSONSchema(schema, {
    io,
    // "format": "date" já diz tudo; a expressão regular gigante só atrapalha a leitura
    override: ({ jsonSchema }) => {
      if (jsonSchema.format) delete jsonSchema.pattern;
    },
  });
  delete json.$schema; // só faz sentido em um arquivo solto
  return json;
}

function queryParameters(schema: z.ZodType) {
  const { properties = {}, required = [] } = toSchema(schema, "input");
  return Object.entries(properties).map(([name, property]) => ({
    name,
    in: "query",
    required: required.includes(name),
    schema: property,
  }));
}

const ok = (description: string, schema: z.ZodType) => ({
  description,
  content: { "application/json": { schema: toSchema(schema) } },
});

const error = (description: string) => ({
  description,
  content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } },
});

const body = (schema: z.ZodType) => ({
  required: true,
  content: { "application/json": { schema: toSchema(schema, "input") } },
});

const PERSON_ID = [
  { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
];
const BOOKING_ID = [
  { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
];
const NEEDS_LOGIN = { security: [{ session: [] }] };
const NO_LOGIN = { 401: error("Falta entrar na conta") };
const TOO_MANY = { 429: error("Muitos pedidos: o limite é de 60 por minuto") };
const ID = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "string", format: "uuid" },
};
const SHEET = {
  description: "Um arquivo CSV, com ponto e vírgula",
  content: { "text/csv": { schema: { type: "string" } } },
};
const INTERNAL = {
  500: error("Erro interno no servidor. Informe o número do cabeçalho X-Request-Id"),
};

// O que quem está em campo muda devolve a noite, como ficou
const FIELD = {
  200: ok("A noite, como ficou", nightDetail),
  ...NO_LOGIN,
  403: error("A noite é de outro guia, ou a sua conta não pode"),
  404: error("Não encontramos"),
  409: error("Não é possível agora. A mensagem diz por quê"),
  ...TOO_MANY,
  ...INTERNAL,
};
const CUSTOMER_ONLY = {
  ...NO_LOGIN,
  403: error("Só para clientes"),
  ...TOO_MANY,
  ...INTERNAL,
};
const GUIDE_ONLY = {
  ...NO_LOGIN,
  403: error("Só para guias"),
  ...TOO_MANY,
  ...INTERNAL,
};

export const openapi = {
  openapi: "3.1.0",
  info: {
    title: "Trilha Celeste",
    version: "1.0.0",
    description:
      "Passeios para ver estrelas, com a nota do céu de cada noite. A agência é fictícia, e os dados são de exemplo.",
  },
  servers: [{ url: "https://cosmicflow.onrender.com" }, { url: "http://localhost:3000" }],
  paths: {
    "/v1/tours": {
      get: {
        operationId: "listTours",
        summary: "Todos os passeios",
        responses: {
          200: ok("Os passeios, em ordem alfabética", tourList),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/tours/{slug}": {
      get: {
        operationId: "getTour",
        summary: "Um passeio",
        parameters: [
          {
            name: "slug",
            in: "path",
            required: true,
            description: "O nome do passeio no endereço, como observacao",
            schema: toSchema(slug),
          },
        ],
        responses: {
          200: ok("O passeio", tourSchema),
          404: error("Passeio não encontrado"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/nights": {
      get: {
        operationId: "listNights",
        summary: "As próximas noites, com a nota do céu",
        description:
          "Mostra só as noites abertas que ainda não começaram. Se a previsão do tempo falhar, a lista sai do mesmo jeito, sem a nota.",
        parameters: queryParameters(nightsQuery),
        responses: {
          200: ok("As noites, da mais próxima para a mais distante", nightList),
          400: error("Algum parâmetro está errado"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/auth/sign-up": {
      post: {
        operationId: "signUp",
        summary: "Cria uma conta de cliente e já entra",
        requestBody: body(signUpBody),
        responses: {
          201: ok("Conta criada", me),
          400: error("Algum campo está errado"),
          409: error("O e-mail já tem conta"),
          429: error("Muitos cadastros do mesmo endereço"),
          ...INTERNAL,
        },
      },
    },
    "/v1/auth/sign-in": {
      post: {
        operationId: "signIn",
        summary: "Entra na conta",
        requestBody: body(signInBody),
        responses: {
          200: ok("Entrou, ou falta o código do celular", signInResult),
          400: error("Algum campo está errado"),
          401: error("E-mail ou senha não conferem"),
          403: error("O acesso desta conta foi retirado"),
          429: error("Muitas tentativas com erro"),
          ...INTERNAL,
        },
      },
    },
    "/v1/auth/demo": {
      post: {
        operationId: "enterDemo",
        summary: "Entra em uma demonstração, sem cadastro",
        description:
          "Cada navegador recebe uma cópia particular dos dados de exemplo, que se apaga em 24 horas. Pedir de novo com outro papel continua na mesma cópia.",
        requestBody: body(demoBody),
        responses: {
          200: ok("Entrou", me),
          400: error("O papel não existe"),
          403: error("O acesso desta pessoa foi retirado dentro da cópia"),
          429: error("Muitas demonstrações do mesmo endereço, ou abertas ao mesmo tempo"),
          ...INTERNAL,
        },
      },
    },
    "/v1/auth/forgot-password": {
      post: {
        operationId: "forgotPassword",
        summary: "Pede por e-mail o link de criar outra senha",
        description: "A resposta é a mesma com ou sem conta, para não revelar quem é cliente.",
        requestBody: body(emailBody),
        responses: {
          202: ok("Pedido recebido", emailRequest),
          400: error("O e-mail não tem o formato certo"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/auth/reset-password": {
      post: {
        operationId: "resetPassword",
        summary: "Troca a senha, com o código do link",
        description:
          "O código vale 1 hora e uma vez só. Trocar a senha desconecta todos os navegadores, e a pessoa entra de novo.",
        requestBody: body(newPasswordBody),
        responses: {
          204: { description: "Senha trocada" },
          400: error("A senha é fraca, ou o link já foi usado ou passou do prazo"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/auth/confirm-email": {
      post: {
        operationId: "confirmEmail",
        summary: "Confirma o e-mail, com o código do link",
        description: "O código vale 24 horas e uma vez só.",
        requestBody: body(linkBody),
        responses: {
          204: { description: "E-mail confirmado" },
          400: error("O link já foi usado ou passou do prazo"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/me/confirmation": {
      post: {
        operationId: "askEmailConfirmation",
        summary: "Pede outro link de confirmação do e-mail",
        ...NEEDS_LOGIN,
        responses: {
          202: ok("Pedido recebido", emailRequest),
          ...NO_LOGIN,
          409: error("O e-mail já está confirmado"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/auth/sign-out": {
      post: {
        operationId: "signOut",
        summary: "Sai da conta",
        responses: { 204: { description: "Saiu" }, ...TOO_MANY, ...INTERNAL },
      },
    },
    "/v1/auth/two-factor/verify": {
      post: {
        operationId: "verifySignInCode",
        summary: "Termina de entrar, com o código do celular ou um código reserva",
        requestBody: body(codeBody),
        responses: {
          200: ok("Entrou", me),
          400: error("O código não tem o formato certo"),
          401: error("O código não confere, ou o tempo para digitar acabou"),
          403: error("O acesso desta conta foi retirado"),
          429: error("Muitas tentativas com erro"),
          ...INTERNAL,
        },
      },
    },
    "/v1/auth/two-factor/setup": {
      post: {
        operationId: "setUpTwoFactor",
        summary: "Começa a ativar o código do celular. Só para a dona",
        ...NEEDS_LOGIN,
        requestBody: body(passwordBody),
        responses: {
          200: ok("O QR Code e os códigos reserva", twoFactorSetup),
          400: error("A senha não confere"),
          ...NO_LOGIN,
          403: error("Esta conta não usa o código"),
          409: error("O código já está ativo"),
          429: error("Muitas tentativas com erro"),
          ...INTERNAL,
        },
      },
    },
    "/v1/auth/two-factor/activate": {
      post: {
        operationId: "activateTwoFactor",
        summary: "Ativa o código e desconecta os outros aparelhos. Só para a dona",
        ...NEEDS_LOGIN,
        requestBody: body(codeBody),
        responses: {
          200: ok("Ativado", me),
          400: error("O código não confere"),
          ...NO_LOGIN,
          403: error("Esta conta não usa o código"),
          409: error("Falta começar a ativação, ou o código já está ativo"),
          429: error("Muitas tentativas com erro"),
          ...INTERNAL,
        },
      },
    },
    "/v1/auth/two-factor/remove": {
      post: {
        operationId: "removeTwoFactor",
        summary: "Desliga o código, para trocar de celular. Só para a dona",
        ...NEEDS_LOGIN,
        requestBody: body(removeTwoFactorBody),
        responses: {
          200: ok("Desligado", me),
          400: error("A senha ou o código não confere"),
          ...NO_LOGIN,
          403: error("Esta conta não usa o código"),
          409: error("O código não está ativo"),
          429: error("Muitas tentativas com erro"),
          ...INTERNAL,
        },
      },
    },
    "/v1/me": {
      get: {
        operationId: "getMe",
        summary: "Quem está com a sessão aberta",
        ...NEEDS_LOGIN,
        responses: { 200: ok("A pessoa", me), ...NO_LOGIN, ...TOO_MANY, ...INTERNAL },
      },
    },
    "/v1/me/profile": {
      get: {
        operationId: "getProfile",
        summary: "Os dados do cadastro de quem entrou",
        ...NEEDS_LOGIN,
        responses: { 200: ok("Os dados", profile), ...CUSTOMER_ONLY },
      },
      put: {
        operationId: "changeProfile",
        summary: "Corrige os próprios dados",
        description: "null apaga o que é opcional. O e-mail não muda por aqui.",
        ...NEEDS_LOGIN,
        requestBody: body(profileBody),
        responses: {
          200: ok("Os dados, como ficaram", profile),
          400: error("Algum campo está errado"),
          ...CUSTOMER_ONLY,
        },
      },
    },
    "/v1/me/data": {
      get: {
        operationId: "downloadData",
        summary: "Um arquivo com tudo o que guardamos sobre quem pede",
        ...NEEDS_LOGIN,
        responses: {
          200: {
            description: "O arquivo, em JSON",
            content: { "application/json": { schema: { type: "object" } } },
          },
          ...NO_LOGIN,
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/me/erase": {
      post: {
        operationId: "eraseAccount",
        summary: "Apaga a conta e sai",
        description:
          "Não tem volta. As reservas antigas ficam, sem dizer de quem eram, para o caixa continuar certo.",
        ...NEEDS_LOGIN,
        requestBody: body(eraseBody),
        responses: {
          204: { description: "Conta apagada" },
          400: error("A senha não confere"),
          ...CUSTOMER_ONLY,
          409: error("Há uma viagem pela frente, ou é uma demonstração"),
        },
      },
    },
    "/v1/me/tours": {
      get: {
        operationId: "listMyTours",
        summary: "Os passeios da cópia de quem pede",
        description:
          "Só faz diferença na demonstração, em que cada visitante tem a própria cópia dos dados.",
        ...NEEDS_LOGIN,
        responses: { 200: ok("Os passeios", tourList), ...NO_LOGIN, ...TOO_MANY, ...INTERNAL },
      },
    },
    "/v1/me/nights": {
      get: {
        operationId: "listMyNights",
        summary: "As próximas noites da cópia de quem pede",
        description: "Igual a /v1/nights, com as noites que esta pessoa consegue reservar.",
        ...NEEDS_LOGIN,
        parameters: queryParameters(nightsQuery),
        responses: {
          200: ok("As noites, da mais próxima para a mais distante", nightList),
          400: error("Algum parâmetro está errado"),
          ...NO_LOGIN,
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/team": {
      get: {
        operationId: "listTeam",
        summary: "A equipe, com contato, e o que cada papel pode. Só para a dona",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("Guias e dona", team),
          ...NO_LOGIN,
          403: error("Só a dona vê a equipe"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
      post: {
        operationId: "inviteGuide",
        summary: "Convida um guia. Só para a dona",
        description:
          "A pessoa recebe um link por e-mail, que vale 7 dias, e cria a própria senha em /v1/auth/reset-password.",
        ...NEEDS_LOGIN,
        requestBody: body(inviteBody),
        responses: {
          201: ok("A pessoa, já na equipe", teamMember),
          400: error("Algum campo está errado"),
          ...NO_LOGIN,
          403: error("Só a dona mexe na equipe"),
          409: error("O e-mail já está cadastrado, ou este site ainda não envia e-mails"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/team/{id}/invite": {
      parameters: PERSON_ID,
      post: {
        operationId: "resendInvite",
        summary: "Envia outro link a quem ainda não criou a senha. Só para a dona",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("A pessoa", teamMember),
          ...NO_LOGIN,
          403: error("Só a dona mexe na equipe"),
          404: error("Guia não encontrado"),
          409: error("Não há convite esperando, ou este site ainda não envia e-mails"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/team/{id}/access": {
      parameters: PERSON_ID,
      put: {
        operationId: "changeAccess",
        summary: "Retira ou devolve o acesso de um guia. Só para a dona",
        description: "Sem acesso, a pessoa sai do sistema na hora. As noites que guiou continuam.",
        ...NEEDS_LOGIN,
        requestBody: body(accessBody),
        responses: {
          200: ok("A pessoa como ficou", teamMember),
          400: error("Algum campo está errado"),
          ...NO_LOGIN,
          403: error("Só a dona mexe na equipe"),
          404: error("Guia não encontrado"),
          409: error("Ainda há noites na agenda desta pessoa"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/activities": {
      get: {
        operationId: "listActivities",
        summary: "Quem da equipe mudou o quê, do mais novo para o mais antigo. Só para a dona",
        ...NEEDS_LOGIN,
        parameters: queryParameters(activitiesQuery),
        responses: {
          200: ok("As mudanças", activityList),
          400: error("Algum parâmetro está errado"),
          ...NO_LOGIN,
          403: error("Só a dona vê o registro"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda": {
      get: {
        operationId: "getAgenda",
        summary: "Todas as noites de um mês, com guia e vagas. Só para a dona",
        description: "Inclui as que já passaram e as canceladas.",
        ...NEEDS_LOGIN,
        parameters: queryParameters(agendaQuery),
        responses: {
          200: ok("As noites do mês, por data", agendaMonth),
          400: error("O mês está em outro formato"),
          ...NO_LOGIN,
          403: error("Só a dona vê a agenda inteira"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/overview": {
      get: {
        operationId: "getOverview",
        summary: "A visão geral da agência. Só para a dona",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("Os números, a próxima saída e o que pede uma decisão", overview),
          ...NO_LOGIN,
          403: error("Só a dona vê a visão geral"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/options": {
      get: {
        operationId: "getNightOptions",
        summary: "O que o formulário de nova noite já traz preenchido. Só para a dona",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("Os passeios e quem pode guiar", nightOptions),
          ...NO_LOGIN,
          403: error("Só a dona abre noites"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/nights": {
      post: {
        operationId: "openNights",
        summary: "Abre uma noite, ou uma por semana. Só para a dona",
        description: "As datas em conflito são puladas e voltam em skipped. As outras são abertas.",
        ...NEEDS_LOGIN,
        requestBody: body(nightsBody),
        responses: {
          201: ok("O que foi aberto e o que foi pulado", nightsResult),
          400: error("Algum campo está errado"),
          ...NO_LOGIN,
          403: error("Só a dona abre noites"),
          409: error("Todas as datas estavam ocupadas: nada foi aberto"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/nights/{id}": {
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
      ],
      get: {
        operationId: "getAgendaNight",
        summary: "Uma noite, com quem reservou. O guia abre só as dele",
        description:
          "Para o guia, os telefones somem dois dias depois do passeio: ele já não precisa deles.",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("A noite", nightDetail),
          ...NO_LOGIN,
          403: error("A noite é de outro guia"),
          404: error("Noite não encontrada"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
      put: {
        operationId: "changeNight",
        summary: "Muda horário, guia e vagas. Só para a dona",
        description: "Se o horário mudar, cada cliente com reserva recebe um aviso.",
        ...NEEDS_LOGIN,
        requestBody: body(nightBody),
        responses: {
          200: ok("A noite como ficou, e quantos clientes serão avisados", nightChanged),
          400: error("Algum campo está errado"),
          ...NO_LOGIN,
          403: error("Só a dona muda a agenda"),
          404: error("Noite não encontrada"),
          409: error(
            "Já começou, o guia está ocupado ou de folga, ou há mais pessoas do que as vagas pedidas",
          ),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/nights/{id}/prep": {
      parameters: [ID],
      put: {
        operationId: "markPrep",
        summary: "Marca um item do material. Só quem guia a noite",
        ...NEEDS_LOGIN,
        requestBody: body(prepBody),
        responses: { ...FIELD, 400: error("O item não existe") },
      },
    },
    "/v1/agenda/nights/{id}/report": {
      parameters: [ID],
      put: {
        operationId: "sendReport",
        summary: "Envia ou corrige o relatório, depois do início. Só quem guiou",
        ...NEEDS_LOGIN,
        requestBody: body(reportBody),
        responses: { ...FIELD, 400: error("Falta dizer o céu ou o que deu para ver") },
      },
    },
    "/v1/agenda/nights/{id}/swap": {
      parameters: [ID],
      post: {
        operationId: "askSwap",
        summary: "O guia pede para trocar. Até a dona responder, a noite continua dele",
        ...NEEDS_LOGIN,
        requestBody: body(swapBody),
        responses: { ...FIELD, 400: error("Falta o motivo") },
      },
      delete: {
        operationId: "withdrawSwap",
        summary: "O guia desiste do pedido",
        ...NEEDS_LOGIN,
        responses: FIELD,
      },
    },
    "/v1/agenda/nights/{id}/swap/refuse": {
      parameters: [ID],
      post: {
        operationId: "refuseSwap",
        summary: "Mantém quem pediu. Para aceitar, mude o guia da noite. Só para a dona",
        ...NEEDS_LOGIN,
        responses: FIELD,
      },
    },
    "/v1/guide": {
      get: {
        operationId: "getGuideHome",
        summary: "As próximas noites de quem guia, e o que pede atenção",
        ...NEEDS_LOGIN,
        responses: { 200: ok("O início do guia", guideHome), ...GUIDE_ONLY },
      },
    },
    "/v1/guide/nights-done": {
      get: {
        operationId: "getNightsDone",
        summary: "As noites que quem entrou já guiou",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("As noites, da mais nova para a mais antiga", nightsDone),
          ...GUIDE_ONLY,
        },
      },
    },
    "/v1/guide/days-off": {
      get: {
        operationId: "getDaysOff",
        summary: "As próximas folgas de quem entrou",
        ...NEEDS_LOGIN,
        responses: { 200: ok("As datas", daysOff), ...GUIDE_ONLY },
      },
    },
    "/v1/guide/days-off/{date}": {
      parameters: [
        { name: "date", in: "path", required: true, schema: { type: "string", format: "date" } },
      ],
      put: {
        operationId: "markDayOff",
        summary: "Marca folga neste dia. Repetir não muda nada",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("As datas, como ficaram", daysOff),
          400: error("A data já passou ou está longe demais"),
          409: error("Há um passeio seu neste dia: peça a troca"),
          ...GUIDE_ONLY,
        },
      },
      delete: {
        operationId: "removeDayOff",
        summary: "Tira a folga",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("As datas, como ficaram", daysOff),
          400: error("A data não existe"),
          ...GUIDE_ONLY,
        },
      },
    },
    "/v1/guide/bookings/{id}/attendance": {
      parameters: [ID],
      put: {
        operationId: "markInField",
        summary: "O guia marca quem chegou, nas noites dele. Repetir não muda nada",
        ...NEEDS_LOGIN,
        requestBody: body(fieldAttendanceBody),
        responses: { ...FIELD, 400: error("Falta dizer se veio ou faltou") },
      },
    },
    "/v1/guide/bookings/{id}/payment": {
      parameters: [ID],
      post: {
        operationId: "receiveInField",
        summary: "O guia recebe no local, nas noites dele",
        ...NEEDS_LOGIN,
        requestBody: body(paymentBody),
        responses: { ...FIELD, 400: error("Falta a forma de pagamento") },
      },
    },
    "/v1/agenda/nights/{id}/targets": {
      parameters: [ID],
      get: {
        operationId: "listNightTargets",
        summary: "As noites que podem receber o grupo desta",
        description: "As próximas do mesmo passeio. fits diz se o grupo inteiro cabe.",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("As noites, por data", nightTargets),
          ...NO_LOGIN,
          403: error("Um guia só vê as das noites dele"),
          404: error("Noite não encontrada"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/nights/{id}/cancel": {
      parameters: [ID],
      post: {
        operationId: "cancelNight",
        summary: "Cancela uma noite inteira",
        description:
          "Com moveTo, o grupo inteiro vai para outra noite do mesmo passeio, e cada cliente confirma. Sem ele, cada um escolhe a data. Se um cliente não couber, ninguém muda. O link de resposta vale 7 dias, ou até o passeio começar.",
        ...NEEDS_LOGIN,
        requestBody: body(cancelNightBody),
        responses: {
          200: ok("Cancelada", nightCancelled),
          400: error("Algum campo está errado"),
          ...NO_LOGIN,
          403: error("Um guia só cancela as noites dele"),
          404: error("Noite não encontrada"),
          409: error("O grupo não cabe, a noite já começou ou já há presença marcada"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/tours": {
      get: {
        operationId: "listOfficeTours",
        summary: "Os passeios, com o que a dona pode mudar. Só para a dona",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("Os passeios", officeTours),
          ...NO_LOGIN,
          403: error("Só a dona muda os passeios"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/tours/{slug}": {
      parameters: [{ name: "slug", in: "path", required: true, schema: toSchema(slug) }],
      put: {
        operationId: "changeTour",
        summary: "Muda preço, vagas de costume e resumo. Só para a dona",
        description: "O preço novo vale só para as reservas novas.",
        ...NEEDS_LOGIN,
        requestBody: body(tourBody),
        responses: {
          200: ok("O passeio como ficou", officeTour),
          400: error("Algum campo está errado"),
          ...NO_LOGIN,
          403: error("Só a dona muda os passeios"),
          404: error("Passeio não encontrado"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/sky": {
      get: {
        operationId: "getSkyOffice",
        summary: "A previsão, as noites em risco e quem recebe os alertas. Só para a dona",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("O céu da agência", skyOffice),
          ...NO_LOGIN,
          403: error("Só a dona cuida dos alertas"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/sky/check": {
      post: {
        operationId: "checkSkyNow",
        summary: "Confere o céu agora. Repetir não repete avisos. Só para a dona",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("O que foi conferido e avisado", skyChecked),
          ...NO_LOGIN,
          403: error("Só a dona cuida dos alertas"),
          503: error("A previsão do tempo não respondeu"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/sky/limit": {
      put: {
        operationId: "changeAlertLimit",
        summary: "Muda a nota que gera um alerta. Só para a dona",
        ...NEEDS_LOGIN,
        requestBody: body(limitBody),
        responses: {
          200: ok("O céu da agência", skyOffice),
          400: error("O limite vai de 1 a 9, de meio em meio"),
          ...NO_LOGIN,
          403: error("Só a dona cuida dos alertas"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/sky/people/{id}": {
      parameters: PERSON_ID,
      put: {
        operationId: "changeAlertEmail",
        summary: "Liga ou desliga os alertas de alguém da equipe. Só para a dona",
        ...NEEDS_LOGIN,
        requestBody: body(alertEmailBody),
        responses: {
          200: ok("O céu da agência", skyOffice),
          400: error("Falta dizer se a pessoa recebe"),
          ...NO_LOGIN,
          403: error("Só a dona cuida dos alertas"),
          404: error("Não é da equipe"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/bookings": {
      get: {
        operationId: "listDeskBookings",
        summary: "As reservas da agência, com busca, filtros e páginas. Só para a dona",
        ...NEEDS_LOGIN,
        parameters: queryParameters(bookingsQuery),
        responses: {
          200: ok("Uma página de reservas", deskBookings),
          400: error("Algum filtro está errado"),
          ...NO_LOGIN,
          403: error("Só a dona vê todas as reservas"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
      post: {
        operationId: "bookForCustomer",
        summary: "Reserva por um cliente, com as mesmas regras do site. Só para a dona",
        description:
          "Envie customerId para quem já tem cadastro, ou name, email e phone para um cliente novo. A idempotencyKey funciona como em POST /v1/bookings.",
        ...NEEDS_LOGIN,
        requestBody: body(deskBookingBody),
        responses: {
          201: ok("Reservado", deskBookingDetail),
          200: ok("Este pedido já tinha virado uma reserva", deskBookingDetail),
          400: error("Algum campo está errado"),
          ...NO_LOGIN,
          403: error("Só a dona reserva por alguém"),
          404: error("Noite não encontrada"),
          409: error("Sem vagas, noite fechada, reserva repetida ou e-mail já cadastrado"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/finance": {
      get: {
        operationId: "getFinance",
        summary: "Recebido, a conferir e previsto, pela data do passeio. Só para a dona",
        ...NEEDS_LOGIN,
        parameters: queryParameters(financeQuery),
        responses: {
          200: ok("Os números do período e o gráfico das semanas", financeResponse),
          400: error("O período não existe"),
          ...NO_LOGIN,
          403: error("Só a dona vê o financeiro"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/finance/sheet": {
      get: {
        operationId: "exportFinance",
        summary: "A planilha do período, com uma linha por noite aberta. Só para a dona",
        description: "Cada download entra no registro.",
        ...NEEDS_LOGIN,
        parameters: queryParameters(financeQuery),
        responses: {
          200: SHEET,
          400: error("O período não existe"),
          ...NO_LOGIN,
          403: error("Só a dona baixa planilhas"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/bookings/sheet": {
      get: {
        operationId: "exportBookings",
        summary: "A planilha das reservas, com os mesmos filtros da lista. Só para a dona",
        description: "Cada download entra no registro. Até 5.000 linhas.",
        ...NEEDS_LOGIN,
        parameters: queryParameters(bookingsFilter),
        responses: {
          200: SHEET,
          400: error("Algum filtro está errado"),
          ...NO_LOGIN,
          403: error("Só a dona baixa planilhas"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/bookings/{id}": {
      parameters: [ID],
      get: {
        operationId: "getDeskBooking",
        summary: "Uma reserva, com quem vai e os pagamentos desfeitos. Só para a dona",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("A reserva", deskBookingDetail),
          ...NO_LOGIN,
          403: error("Só a dona vê todas as reservas"),
          404: error("Reserva não encontrada"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/bookings/{id}/cancel": {
      parameters: [ID],
      post: {
        operationId: "cancelDeskBooking",
        summary: "Cancela a pedido do cliente, mesmo fora do prazo do site. Só para a dona",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("A reserva como ficou", deskBookingDetail),
          ...NO_LOGIN,
          403: error("Só a dona cancela por alguém"),
          404: error("Reserva não encontrada"),
          409: error("O passeio já começou, ou a chegada já foi registrada"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/bookings/{id}/link": {
      parameters: [ID],
      post: {
        operationId: "sendRescheduleLink",
        summary: "Envia outro link de remarcação, para quem perdeu o prazo. Só para a dona",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("A reserva como ficou", deskBookingDetail),
          ...NO_LOGIN,
          403: error("Só a dona envia"),
          404: error("Reserva não encontrada"),
          409: error("O link atual ainda vale, ou a reserva não espera resposta"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/bookings/{id}/payment": {
      parameters: [ID],
      post: {
        operationId: "receivePayment",
        summary: "Registra o pagamento no local. Para a dona e para o guia da noite",
        description: "O valor é o combinado na reserva. Receber também marca a chegada.",
        ...NEEDS_LOGIN,
        requestBody: body(paymentBody),
        responses: {
          200: ok("A reserva como ficou", deskBookingDetail),
          400: error("Forma de pagamento desconhecida"),
          ...NO_LOGIN,
          403: error("A noite é de outro guia, ou a conta não é da equipe"),
          404: error("Reserva não encontrada"),
          409: error("Já está paga, a pessoa faltou, ou o dia do passeio não chegou"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/bookings/{id}/payment/undo": {
      parameters: [ID],
      post: {
        operationId: "undoPayment",
        summary: "Desfaz o pagamento. Só para a dona",
        description: "Nada é apagado: o pagamento fica guardado, com quem desfez e quando.",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("A reserva como ficou", deskBookingDetail),
          ...NO_LOGIN,
          403: error("Só a dona desfaz um pagamento"),
          404: error("Reserva não encontrada"),
          409: error("Não há pagamento para desfazer"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/bookings/{id}/attendance": {
      parameters: [ID],
      put: {
        operationId: "markAttendance",
        summary: "Marca chegada ou falta. Para a dona e para o guia da noite",
        description: "Apagar a marca, com null, é só para a dona.",
        ...NEEDS_LOGIN,
        requestBody: body(attendanceBody),
        responses: {
          200: ok("A reserva como ficou", deskBookingDetail),
          400: error("Presença desconhecida"),
          ...NO_LOGIN,
          403: error("A noite é de outro guia, ou a conta não é da equipe"),
          404: error("Reserva não encontrada"),
          409: error("Já está paga, ou o dia do passeio não chegou"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/customers": {
      get: {
        operationId: "listCustomers",
        summary: "Os clientes, com busca e páginas. Só para a dona",
        ...NEEDS_LOGIN,
        parameters: queryParameters(customersQuery),
        responses: {
          200: ok("Uma página de clientes", deskCustomers),
          400: error("Algum filtro está errado"),
          ...NO_LOGIN,
          403: error("Só a dona vê os clientes"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/customers/sheet": {
      get: {
        operationId: "exportCustomers",
        summary: "A planilha dos clientes. Só para a dona",
        description: "Cada download entra no registro. Até 5.000 linhas.",
        ...NEEDS_LOGIN,
        parameters: queryParameters(customersFilter),
        responses: {
          200: SHEET,
          400: error("Algum filtro está errado"),
          ...NO_LOGIN,
          403: error("Só a dona baixa planilhas"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/agenda/customers/{id}": {
      parameters: [ID],
      get: {
        operationId: "getCustomer",
        summary: "A ficha de um cliente, com todas as reservas. Só para a dona",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("A ficha", deskCustomerDetail),
          ...NO_LOGIN,
          403: error("Só a dona vê os clientes"),
          404: error("Cliente não encontrado"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/bookings": {
      post: {
        operationId: "createBooking",
        summary: "Reserva vagas em uma noite. Só para clientes",
        description:
          "Sorteie uma idempotencyKey para cada tentativa e repita a mesma se a resposta não chegar: o servidor devolve a reserva que já fez, com 200.",
        ...NEEDS_LOGIN,
        requestBody: body(bookingBody),
        responses: {
          201: ok("Reservado", bookingSchema),
          200: ok("Este pedido já tinha virado uma reserva", bookingSchema),
          400: error("Algum campo está errado"),
          ...NO_LOGIN,
          403: error("Só clientes reservam"),
          404: error("Noite não encontrada"),
          409: error(
            "Lotou, já começou, foi cancelada, o preço mudou ou a pessoa já reservou esta noite",
          ),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
      get: {
        operationId: "listBookings",
        summary: "As reservas de quem pede",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("As reservas, da noite mais distante para a mais antiga", bookingList),
          ...NO_LOGIN,
          403: error("Só clientes têm reservas"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/bookings/{id}": {
      get: {
        operationId: "getBooking",
        summary: "Uma reserva de quem pede",
        ...NEEDS_LOGIN,
        parameters: BOOKING_ID,
        responses: {
          200: ok("A reserva, com a nota do céu e se dá para cancelar", bookingDetail),
          ...NO_LOGIN,
          403: error("Só clientes têm reservas"),
          404: error("Não existe, ou é de outra pessoa"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/bookings/{id}/cancel": {
      post: {
        operationId: "cancelBooking",
        summary: "Cancela uma reserva",
        description:
          "Até 48 horas antes, ou até a hora do passeio se a nota do céu estiver abaixo de 4. Quem confere o prazo e a nota é o servidor. Cancelar de novo devolve a mesma resposta.",
        ...NEEDS_LOGIN,
        parameters: BOOKING_ID,
        responses: {
          200: ok("Cancelada", bookingDetail),
          ...NO_LOGIN,
          403: error("Só clientes têm reservas"),
          404: error("Não existe, ou é de outra pessoa"),
          409: error("O prazo acabou, o passeio já começou ou a previsão não respondeu"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/bookings/{id}/reschedule": {
      parameters: BOOKING_ID,
      get: {
        operationId: "getReschedule",
        summary: "A remarcação que espera a resposta de quem reservou",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("A noite nova, se há uma, e as outras em que o grupo cabe", offer),
          ...NO_LOGIN,
          404: error("Não há remarcação nesta reserva"),
          410: error("Já respondida, ou o prazo acabou"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
      post: {
        operationId: "answerReschedule",
        summary: "Aceita a nova data, escolhe outra ou cancela",
        description: "Vale uma vez só, por aqui ou pelo link do e-mail.",
        ...NEEDS_LOGIN,
        requestBody: body(offerAnswer),
        responses: {
          200: ok("A reserva como ficou", answered),
          400: error("Algum campo está errado"),
          ...NO_LOGIN,
          404: error("Não há remarcação, ou a noite não é deste passeio"),
          409: error("A noite lotou, ou a pessoa já tem reserva nela"),
          410: error("Já respondida, ou o prazo acabou"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/reschedule": {
      post: {
        operationId: "openRescheduleLink",
        summary: "Abre o link de remarcação do e-mail, sem login",
        description: "Só mostra a proposta. O código vai no corpo, para não ficar em registros.",
        requestBody: body(linkBody),
        responses: {
          200: ok("A proposta da agência", offer),
          400: error("Falta o código"),
          404: error("O código não existe"),
          410: error("O link já foi usado, foi trocado por outro ou passou do prazo"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/reschedule/answer": {
      post: {
        operationId: "answerRescheduleLink",
        summary: "Responde pelo link do e-mail. O código funciona uma vez só",
        requestBody: body(codeAnswer),
        responses: {
          200: ok("A reserva como ficou", answered),
          400: error("Algum campo está errado"),
          404: error("O código não existe, ou a noite não é deste passeio"),
          409: error("A noite lotou, ou a pessoa já tem reserva nela"),
          410: error("O link já foi usado, foi trocado por outro ou passou do prazo"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/bookings/{id}/travelers": {
      put: {
        operationId: "setTravelers",
        summary: "Diz quem vai, com um nome para cada vaga",
        description: "Substitui tudo o que foi enviado antes. O que não vier é apagado.",
        ...NEEDS_LOGIN,
        parameters: BOOKING_ID,
        requestBody: body(travelersBody),
        responses: {
          200: ok("Guardado", bookingDetail),
          400: error("Falta um nome, ou algum campo está errado"),
          ...NO_LOGIN,
          403: error("Só clientes têm reservas"),
          404: error("Não existe, ou é de outra pessoa"),
          409: error("A reserva foi cancelada, ou o passeio já começou"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/messages": {
      get: {
        operationId: "listMessages",
        summary: "Os e-mails da agência para quem pede",
        description: "Os 50 mais recentes. Na demonstração, nada é enviado de verdade.",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("As mensagens, da mais nova para a mais antiga", messageList),
          ...NO_LOGIN,
          403: error("Só clientes recebem mensagens"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/watches": {
      get: {
        operationId: "listWatches",
        summary: "As noites que a pessoa pediu para acompanhar",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("Os pedidos que ainda esperam", watchList),
          ...NO_LOGIN,
          403: error("Só clientes pedem este aviso"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/watches/{id}": {
      parameters: [ID],
      put: {
        operationId: "watchNight",
        summary: "Avise se o céu desta noite melhorar",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("Os pedidos que ainda esperam", watchList),
          ...NO_LOGIN,
          403: error("Só clientes pedem este aviso"),
          404: error("A noite não existe, começou ou foi cancelada"),
          409: error("O céu já está melhor, ou a previsão ainda não saiu"),
          503: error("A previsão do tempo não respondeu"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
      delete: {
        operationId: "stopWatching",
        summary: "Não avise mais",
        ...NEEDS_LOGIN,
        responses: {
          200: ok("Os pedidos que ainda esperam", watchList),
          ...NO_LOGIN,
          403: error("Só clientes pedem este aviso"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/jobs/sky-watch": {
      post: {
        operationId: "runSkyWatch",
        summary:
          "A tarefa do robô: confere o céu, avisa quem precisa e apaga as demonstrações vencidas",
        description: "Só com o segredo combinado, no cabeçalho Authorization.",
        security: [{ job: [] }],
        responses: {
          200: ok("O que foi feito", dailyJob),
          401: error("O segredo não confere"),
          503: error("A previsão não respondeu, ou falta configurar o segredo"),
          ...TOO_MANY,
          ...INTERNAL,
        },
      },
    },
    "/v1/sky-score": {
      get: {
        operationId: "getSkyScore",
        summary: "A nota do céu de um lugar qualquer",
        parameters: queryParameters(skyScoreParams),
        responses: {
          200: ok("A nota, ou o motivo de não haver uma", skyScoreResult),
          400: error("Algum parâmetro está errado"),
          ...TOO_MANY,
          ...INTERNAL,
          502: error("A previsão do tempo não respondeu"),
        },
      },
    },
  },
  components: {
    schemas: { Error: toSchema(errorBody) },
    securitySchemes: {
      job: { type: "http", scheme: "bearer" },
      session: {
        type: "apiKey",
        in: "cookie",
        name: "__Secure-trilha.session_token",
        description: "O servidor cria este cookie quando a pessoa entra",
      },
    },
  },
};
