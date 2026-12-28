/*
 * O REGISTRO: o que a equipe fez, em palavras. Regra pura.
 * Os nomes e os valores são os do dia da mudança: se o passeio mudar de nome, a linha antiga não muda.
 */
import type {
  Attendance,
  AuditKind,
  NightCancelReason,
  PaymentMethod,
} from "../generated/prisma/enums.ts";

type Value = string | number;
export interface Change {
  field: "price" | "usualSeats" | "summary" | "time" | "guide" | "seats";
  from: Value;
  to: Value;
}

interface BookingFacts {
  code: string;
  tour: string;
  date: string;
  people: number;
}
interface PaymentFacts {
  code: string;
  amountCents: number;
  method: PaymentMethod;
}

export const METHODS: Record<PaymentMethod, string> = {
  pix: "Pix",
  card: "cartão",
  cash: "dinheiro",
};

export const NIGHT_REASONS: Record<NightCancelReason, string> = {
  sky: "previsão de céu fechado",
  rain: "previsão de chuva forte",
  guide: "imprevisto com quem ia guiar",
  road: "problema na estrada",
};

interface NightFacts {
  tour: string;
  date: string;
}

interface Details {
  nights_opened: { tour: string; guide: string; dates: string[] };
  night_changed: { tour: string; date: string; changes: Change[] };
  tour_changed: { tour: string; changes: Change[] };
  guide_invited: { person: string };
  access_removed: { person: string };
  access_restored: { person: string };
  // Do cliente fica só o código da reserva: esta tabela não se apaga, e o nome dele precisa poder sumir
  booking_made: BookingFacts;
  booking_cancelled: BookingFacts;
  payment_received: PaymentFacts;
  payment_undone: PaymentFacts;
  attendance_marked: { code: string; attendance: Attendance | null };
  sheet_downloaded: { sheet: Sheet; rows: number };
  night_cancelled: {
    tour: string;
    date: string;
    reason: NightCancelReason;
    movedTo: string | null;
    bookings: number;
  };
  link_sent: { code: string };
  alert_limit_changed: { from: number; to: number };
  alert_email_changed: { person: string; on: boolean };
  // O motivo da troca não entra: ele pode falar da vida do guia, e esta tabela não se apaga
  swap_requested: NightFacts;
  swap_withdrawn: NightFacts;
  swap_refused: NightFacts & { guide: string };
  day_off_marked: { date: string };
  day_off_removed: { date: string };
  report_sent: NightFacts & { again: boolean };
}
export type AuditEvent = { [K in AuditKind]: { kind: K; details: Details[K] } }[AuditKind];

// Só o que mudou de verdade. Salvar sem mexer em nada não deixa linha no registro
export const changesBetween = (all: Change[]) => all.filter(({ from, to }) => from !== to);

const LIST = new Intl.ListFormat("pt-BR", { type: "conjunction" });
const PRICE = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 0,
});

const money = (value: Value) => PRICE.format(Number(value) / 100);
const grade = (value: number) => value.toLocaleString("pt-BR");
const day = (date: string) => `${date.slice(8)}/${date.slice(5, 7)}`;

function describeChange({ field, from, to }: Change): string {
  switch (field) {
    case "price":
      return `preço de ${money(from)} para ${money(to)}`;
    case "usualSeats":
      return `vagas de costume de ${from} para ${to}`;
    case "summary":
      return "o resumo";
    case "time":
      return `horário de ${from} para ${to}`;
    case "guide":
      return `guia de ${from} para ${to}`;
    case "seats":
      return `vagas de ${from} para ${to}`;
  }
}
const SHEETS = {
  bookings: "de reservas",
  customers: "de clientes",
  finance: "do financeiro",
};
export type Sheet = keyof typeof SHEETS;

const describeNight = ({ tour, date }: NightFacts) => `na noite de ${day(date)}, ${tour}`;
const describeChanges = (changes: Change[]) => LIST.format(changes.map(describeChange));

const describeBooking = ({ code, tour, date, people }: BookingFacts) =>
  `${code}, de ${tour}, em ${day(date)}, para ${people === 1 ? "1 pessoa" : `${people} pessoas`}`;

export function describeEvent({ kind, details }: AuditEvent): string {
  switch (kind) {
    case "nights_opened": {
      const { tour, guide, dates } = details;
      const nights = dates.length === 1 ? "1 noite" : `${dates.length} noites`;
      return `Abriu ${nights} de ${tour}, com ${guide}: ${LIST.format(dates.map(day))}`;
    }
    case "night_changed":
      return `Mudou a noite de ${day(details.date)}, ${details.tour}: ${describeChanges(details.changes)}`;
    case "tour_changed":
      return `Mudou o passeio ${details.tour}: ${describeChanges(details.changes)}`;
    case "guide_invited":
      return `Convidou ${details.person} para a equipe`;
    case "access_removed":
      return `Retirou o acesso de ${details.person}`;
    case "access_restored":
      return `Devolveu o acesso de ${details.person}`;
    case "booking_made":
      return `Fez a reserva ${describeBooking(details)}`;
    case "booking_cancelled":
      return `Cancelou a reserva ${describeBooking(details)}`;
    case "payment_received":
      return `Recebeu ${money(details.amountCents)} da reserva ${details.code}, em ${METHODS[details.method]}`;
    case "payment_undone":
      return `Desfez o pagamento de ${money(details.amountCents)} da reserva ${details.code}, em ${METHODS[details.method]}`;
    case "attendance_marked": {
      const { code, attendance } = details;
      if (attendance === null) return `Apagou a presença da reserva ${code}`;
      return `Marcou ${attendance === "came" ? "a chegada" : "a falta"} da reserva ${code}`;
    }
    case "night_cancelled": {
      const { tour, date, reason, movedTo, bookings } = details;
      const what = `Cancelou a noite de ${day(date)}, ${tour}: ${NIGHT_REASONS[reason]}`;
      if (bookings === 0) return what;
      const group = bookings === 1 ? "1 reserva" : `${bookings} reservas`;
      return movedTo
        ? `${what}. Moveu ${group} para ${day(movedTo)}`
        : `${what}. Pediu outra data para ${group}`;
    }
    case "link_sent":
      return `Enviou outro link de remarcação para a reserva ${details.code}`;
    case "alert_limit_changed":
      return `Mudou o limite do alerta de céu de ${grade(details.from)} para ${grade(details.to)}`;
    case "alert_email_changed":
      return `${details.on ? "Ligou" : "Desligou"} os alertas de céu por e-mail de ${details.person}`;
    case "swap_requested":
      return `Pediu troca de guia ${describeNight(details)}`;
    case "swap_withdrawn":
      return `Desistiu da troca de guia ${describeNight(details)}`;
    case "swap_refused":
      return `Manteve ${details.guide} ${describeNight(details)}`;
    case "day_off_marked":
      return `Marcou folga em ${day(details.date)}`;
    case "day_off_removed":
      return `Tirou a folga de ${day(details.date)}`;
    case "report_sent":
      return `${details.again ? "Corrigiu" : "Enviou"} o relatório ${describeNight(details).replace("na", "da")}`;
    case "sheet_downloaded": {
      const { sheet, rows } = details;
      return `Baixou a planilha ${SHEETS[sheet]}, com ${rows === 1 ? "1 linha" : `${rows} linhas`}`;
    }
  }
}
