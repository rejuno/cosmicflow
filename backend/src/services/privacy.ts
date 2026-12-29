/*
 * OS DADOS DE QUEM ENTROU: ver, corrigir, baixar e apagar (LGPD, decisão 0025).
 */
import type { MessageKind } from "../generated/prisma/enums.ts";
import { bookingCode } from "../domain/bookings.ts";
// eslint-disable-next-line no-restricted-imports -- a limpeza também apaga sessões e códigos vencidos
import { getDb } from "../lib/db.ts";
import { errorMessage, HttpError } from "../lib/errors.ts";
import { log } from "../lib/log.ts";
import {
  deleteOldData,
  erasePerson,
  findEverything,
  findProfile,
  saveProfile,
  type Everything,
} from "../lib/privacy.ts";
import type { Me } from "../schemas/account.ts";
import type { Profile, ProfileBody } from "../schemas/privacy.ts";
import { signOut } from "./account.ts";
import { checkPassword } from "./twoFactor.ts";

interface Own {
  workspaceId: string;
  user: Me;
}

const dateOf = (date: Date) => date.toISOString().slice(0, 10);

const toProfile = ({ birthDate, ...rest }: Awaited<ReturnType<typeof findProfile>>): Profile => ({
  ...rest,
  birthDate: birthDate && dateOf(birthDate),
});

export const getProfile = async ({ workspaceId, user }: Own): Promise<Profile> =>
  toProfile(await findProfile(workspaceId, user.id));

export const changeProfile = async ({ workspaceId, user }: Own, body: ProfileBody) =>
  toProfile(await saveProfile(workspaceId, user.id, body));

/* BAIXAR. O arquivo é para a pessoa ler: os nomes dos campos são em português */

const MESSAGES: Record<MessageKind, string> = {
  booking_confirmed: "Reserva confirmada",
  booking_cancelled: "Reserva cancelada",
  night_changed: "Mudança no horário",
  night_moved: "Noite cancelada, com outra data guardada",
  night_cancelled: "Noite cancelada, para escolher outra data",
  date_confirmed: "Data nova confirmada",
  reschedule_expired: "Prazo da remarcação encerrado",
  sky_alert: "Alerta de céu ruim",
  sky_improved: "O céu melhorou",
  swap_requested: "Pedido de troca de guia",
  swap_accepted: "Troca de guia aceita",
  swap_refused: "Troca de guia recusada",
  night_assigned: "Noite nova para guiar",
  night_updated: "Mudança em uma noite para guiar",
  password_reset: "Link para criar outra senha",
  password_changed: "Senha trocada",
  email_confirmation: "Link para confirmar o e-mail",
  team_invite: "Convite para a equipe",
};
const STATUS = {
  confirmed: "confirmada",
  awaiting_customer: "esperando sua resposta",
  choose_date: "esperando você escolher a data",
  cancelled: "cancelada",
};
const METHOD = { pix: "Pix", card: "cartão", cash: "dinheiro" };
const ROLE = { customer: "cliente", guide: "guia", owner: "dona" };

const reais = (cents: number) => cents / 100;
const nightOf = ({ night }: { night: { nightDate: Date; tour: { name: string } } }) => ({
  passeio: night.tour.name,
  data_da_noite: dateOf(night.nightDate),
});

function toFile(row: Everything, now: Date) {
  return {
    sobre_este_arquivo:
      "Tudo o que a Trilha Celeste guarda sobre você. Os horários estão em UTC, 3 horas à frente de Brasília. A senha não aparece: nem nós sabemos qual é.",
    gerado_em: now,
    conta: {
      nome: row.name,
      email: row.email,
      email_confirmado: row.emailVerified,
      telefone: row.phone,
      data_de_nascimento: row.birthDate && dateOf(row.birthDate),
      cidade: row.city,
      contato_de_emergencia: row.emergencyContactName && {
        nome: row.emergencyContactName,
        telefone: row.emergencyContactPhone,
      },
      avisos_por_email: row.notifyByEmail,
      avisos_por_whatsapp: row.notifyByWhatsapp,
      papel: ROLE[row.role],
      criada_em: row.createdAt,
      regras_aceitas_em: row.termsAcceptedAt,
    },
    reservas: row.bookings.map((booking) => ({
      codigo: bookingCode(booking.id),
      ...nightOf(booking),
      feita_em: booking.createdAt,
      situacao: STATUS[booking.status],
      pessoas: booking.people,
      preco_por_pessoa_em_reais: reais(booking.unitPriceCents),
      quem_vai: booking.travelers.map(({ name }) => name),
      recado_para_o_guia: booking.guideNote,
      presenca: booking.attendance && (booking.attendance === "came" ? "veio" : "faltou"),
      pagamentos: booking.payments.map((payment) => ({
        em: payment.createdAt,
        valor_em_reais: reais(payment.amountCents),
        forma: METHOD[payment.method],
        desfeito_em: payment.undoneAt,
      })),
    })),
    pedidos_de_aviso_do_ceu: row.watches.map((watch) => ({
      ...nightOf(watch),
      pedido_em: watch.createdAt,
    })),
    mensagens: row.messages.map(({ kind, createdAt }) => ({
      assunto: MESSAGES[kind],
      em: createdAt,
    })),
    navegadores_conectados: row.sessions.map(({ createdAt, userAgent }) => ({
      desde: createdAt,
      navegador: userAgent,
    })),
    ...(row.role !== "customer" && {
      trabalho: {
        folgas: row.daysOff.map(({ date }) => dateOf(date)),
        pedidos_de_troca: row.swaps.map((swap) => ({
          ...nightOf(swap),
          pedido_em: swap.createdAt,
          motivo: swap.reason,
        })),
        relatorios: row.reports.map((report) => ({
          ...nightOf(report),
          escrito_em: report.createdAt,
          o_que_foi_visto: report.seen,
          problema: report.issue,
        })),
      },
    }),
  };
}

export async function downloadData({ workspaceId, user }: Own, now = new Date()): Promise<string> {
  return JSON.stringify(toFile(await findEverything(workspaceId, user.id), now), null, 2);
}

/* APAGAR */

const AHEAD =
  "Você tem uma viagem pela frente. Cancele em Minhas viagens ou espere o dia do passeio passar. Depois, volte aqui.";

// Devolve os cookies que o navegador precisa apagar
export async function eraseAccount(
  { workspaceId, user }: Own,
  password: string,
  headers: Headers,
  now = new Date(),
): Promise<string[]> {
  if (user.demoUntil) {
    throw new HttpError(409, "Na demonstração a conta é inventada, e some sozinha em 24 horas");
  }
  await checkPassword(password, headers);
  if (!(await erasePerson(workspaceId, user.id, now))) throw new HttpError(409, AHEAD);
  return signOut(headers);
}

/* A LIMPEZA PELO PRAZO, chamada pelo robô duas vezes por dia */

// Nunca falha: se der erro, o vigia do céu trabalha do mesmo jeito, e a limpeza volta na próxima
export async function cleanOldData(now = new Date()): Promise<number> {
  try {
    const cleaned = await deleteOldData(getDb(), now);
    const total = Object.values(cleaned).reduce((sum, count) => sum + count, 0);
    if (total > 0) log.info(`Limpeza pelo prazo: ${JSON.stringify(cleaned)}`);
    return total;
  } catch (err) {
    log.error(`Falha na limpeza pelo prazo: ${errorMessage(err)}`);
    return 0;
  }
}
