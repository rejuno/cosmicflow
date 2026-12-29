/*
 * FORMATO DAS RESPOSTAS DO BACKEND
 * Um lugar só para descrever o que cada rota devolve.
 * Se o backend mudar uma resposta, o TypeScript aponta todos os componentes afetados.
 */

export type Language = "pt" | "en" | "es" | "ja";

// GET /api/apod
export type Apod = {
  date: string;
  title: string;
  explanation: string;
  url?: string;
  media_type?: "image" | "video";
};

// GET /api/moon
export type MoonPhase = {
  moon_phase: string;
  illumination: number;
  phase: number;
};

// GET /api/astronaut
export type Astronaut = {
  id: string;
  name: string;
  profile_image: string;
  image_credit_url: string;
};

// GET /api/sky
export type SkyChart = {
  imageUrl: string | null;
};

/* TRILHA CELESTE (/v1). O contrato completo está em docs/api.md */

export type SkyLevel = "good" | "fair" | "poor";

// GET /v1/sky-score. Sem nota quando o céu não escurece de verdade: "reason" diz por quê
export type SkyScore =
  | {
      date: string;
      score: number;
      level: SkyLevel;
      cloudCover: number;
      moonIllumination: number;
      darkStart: string;
    }
  | { date: string; score: null; reason: string };

// GET /v1/tours
export type Tour = {
  slug: string;
  name: string;
  summary: string;
  priceCents: number;
  place: { name: string };
};

// A nota só existe para os próximos 7 dias, e a previsão pode falhar sem derrubar a lista
export type NightSky =
  { status: "available"; score: number; level: SkyLevel } | { status: "too_early" | "unavailable" };

// GET /v1/nights
export type Night = {
  id: string;
  date: string;
  startsAt: string;
  seats: number; // o tamanho do grupo
  freeSeats: number; // o que ainda dá para reservar
  guide: { name: string };
  tour: { slug: string; name: string; priceCents: number };
  sky: NightSky;
};

// GET /v1/bookings, e a resposta de reservar
export type Booking = {
  id: string;
  status: "confirmed" | "awaiting_customer" | "choose_date" | "cancelled";
  people: number;
  unitPriceCents: number; // o preço combinado, mesmo que a tabela mude depois
  totalCents: number;
  createdAt: string;
  night: {
    id: string;
    date: string;
    startsAt: string;
    tour: { slug: string; name: string };
    place: { name: string; city: string };
    guide: { name: string };
  };
};

// GET /v1/bookings/{id}, e a resposta de cancelar e de dizer quem vai
export type BookingDetail = Booking & {
  travelers: string[]; // vazio até a pessoa informar
  guideNote: string | null;
  emergencyContact: { name: string; phone: string } | null;
  sky: NightSky;
  // Quem decide é o servidor: a tela só mostra a resposta
  cancellation: {
    allowed: boolean;
    answer:
      | "in_time"
      | "bad_sky"
      | "too_late"
      | "sky_unknown"
      | "started"
      | "already_cancelled"
      | "checked_in";
    freeUntil: string;
  };
  cancelledAt: string | null;
  cancelReason: CancelReason | null;
};

// PUT /v1/bookings/{id}/travelers. O que não for enviado é apagado
export type TravelersData = {
  travelers: string[];
  guideNote?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
};

// POST /v1/bookings. A chave é a mesma ao repetir uma tentativa sem resposta
export type NewBooking = {
  nightId: string;
  people: number;
  idempotencyKey: string;
  seenPriceCents: number; // por pessoa. Se a dona mudou o preço, o servidor recusa
};

// GET /v1/messages. "simulated": só aparece no site, nada foi enviado
export type Message = {
  id: string;
  kind:
    | "booking_confirmed"
    | "booking_cancelled"
    | "night_changed"
    | "night_moved"
    | "night_cancelled"
    | "date_confirmed"
    | "reschedule_expired"
    | "sky_improved";
  status: "pending" | "sent" | "simulated" | "failed";
  date: string;
  subject: string;
  text: string;
};

// GET /v1/agenda. A noite como a dona vê: também as passadas e as canceladas
export type AgendaNight = {
  id: string;
  date: string;
  startsAt: string;
  status: "open" | "cancelled";
  seats: number;
  takenSeats: number;
  tour: { slug: string; name: string };
  guide: { id: string; name: string };
  sky: NightSky | null; // null: já começou ou foi cancelada
};

// GET /v1/team
export type TeamMember = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: "guide" | "owner";
  active: boolean; // falso: o acesso foi retirado
  invited: boolean; // ainda não criou a senha
  nextNights: number;
};
type Rule = "always" | "ownNights" | "never";
export type Team = {
  data: TeamMember[];
  permissions: { action: string; guide: Rule; owner: Rule }[];
};
export type GuideInvite = { name: string; email: string; phone: string };

// GET /v1/activities
export type Activities = {
  data: { id: string; date: string; person: string; text: string }[];
  page: number;
  pageSize: number;
  total: number;
};

// GET /v1/agenda/overview
export type Overview = {
  numbers: {
    nights: number; // nos próximos 30 dias, como as três abaixo
    seats: number;
    takenSeats: number;
    toReceiveCents: number;
    weekNights: number;
    weekPeople: number;
  };
  waiting: number; // clientes que não responderam a uma remarcação
  skyLate: boolean; // o robô que confere o céu não aparece há mais de um dia
  toCheck: number; // noites que passaram sem pagamento nem falta
  swaps: { guide: string; night: NightLabel }[]; // guias esperando a resposta da dona
  issues: { guide: string; text: string; night: NightLabel }[]; // o que os relatórios contam
  next: AgendaNight | null;
  week: AgendaNight[];
  decisions: { kind: "closed_sky" | "few_bookings"; night: AgendaNight }[];
};

// GET /v1/agenda/options: o que o formulário de nova noite já traz preenchido
export type NightOptions = {
  tours: {
    slug: string;
    name: string;
    defaultSeats: number;
    time: string | null; // o horário da última noite; null se nunca houve uma
    guideId: string | null;
  }[];
  guides: { id: string; name: string }[];
};

// POST /v1/agenda/nights
export type NewNights = {
  tour: string;
  guideId: string;
  date: string;
  time: string;
  seats: number;
  weeks: number; // uma noite por semana; 1 é só esta
};
export type NightsResult = {
  created: string[];
  skipped: { date: string; reason: "guide_busy" | "guide_day_off" | "tour_repeated" }[];
};

// GET /v1/agenda/nights/:id
export type NightDetail = AgendaNight & {
  work: NightWork;
  place: { name: string; city: string };
  toReceiveCents: number;
  cancelReason: NightCancelReason | null;
  editable: boolean; // falso: já começou ou foi cancelada
  receivedCents: number;
  checkInOpen: boolean; // a partir do dia do passeio
  bookings: {
    id: string;
    status: Booking["status"]; // awaiting_customer: guarda lugar, sem confirmar
    people: number;
    totalCents: number;
    attendance: Attendance | null;
    payment: Payment | null;
    customer: { id: string; name: string; phone: string | null };
    travelers: string[]; // vazio até o cliente informar
    guideNote: string | null;
    emergencyContact: { name: string; phone: string } | null;
  }[];
};

// PUT /v1/agenda/nights/:id
export type NightChange = { guideId: string; time: string; seats: number };
export type NightChanged = { night: NightDetail; notified: number };

// GET /v1/agenda/tours
export type OfficeTour = {
  slug: string;
  name: string;
  summary: string;
  priceCents: number;
  defaultSeats: number;
  durationMinutes: number;
  place: { name: string; city: string };
  nextNights: number;
};
export type TourChange = Pick<OfficeTour, "priceCents" | "defaultSeats" | "summary">;

// GET /v1/me, e a resposta de criar conta e de entrar
// O que a pessoa contou no cadastro. null: ficou em branco
export interface Profile {
  name: string;
  email: string;
  phone: string | null;
  birthDate: string | null; // AAAA-MM-DD
  city: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  notifyByEmail: boolean;
  notifyByWhatsapp: boolean;
}

export type Person = {
  id: string;
  name: string;
  email: string;
  role: "customer" | "guide" | "owner";
  emailConfirmed: boolean; // a pessoa abriu o link que chegou no e-mail
  twoFactor: boolean; // o código do celular está ativo
  demoUntil: string | null; // quando a demonstração se apaga; null em uma conta de verdade
};

// POST /v1/auth/two-factor/setup
export type TwoFactorSetup = { uri: string; backupCodes: string[] };

// POST /v1/auth/sign-up
export type SignUpData = {
  name: string;
  birthDate: string;
  phone: string;
  city?: string;
  email: string;
  password: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  notifyByEmail: boolean;
  notifyByWhatsapp: boolean;
  acceptedTerms: boolean;
};

/* CANCELAR UMA NOITE INTEIRA */
export type NightCancelReason = "sky" | "rain" | "guide" | "road";
type OtherNight = Pick<Night, "id" | "date" | "startsAt" | "freeSeats" | "sky">;

// GET /v1/agenda/nights/{id}/targets
export type NightTarget = OtherNight & {
  guide: { name: string };
  repeated: number; // clientes do grupo que já têm reserva nela
  fits: boolean; // o grupo inteiro pode ir
};
export type NightTargets = { people: number; data: NightTarget[] };

// POST /v1/agenda/nights/{id}/cancel. Sem moveTo, cada cliente escolhe a data
export type NightCancel = { reason: NightCancelReason; moveTo?: string };
export type NightCancelled = {
  notified: number;
  movedTo: string | null;
  emailed: boolean; // falso: o site não envia e-mails
};

// GET /v1/bookings/{id}/reschedule e POST /v1/reschedule
export type Offer = {
  bookingId: string;
  tour: { slug: string; name: string };
  place: { name: string };
  people: number;
  totalCents: number;
  from: { date: string; reason: NightCancelReason | null };
  // A noite em que a agência já guardou lugar. null: a pessoa escolhe
  night: Pick<Night, "id" | "date" | "startsAt" | "guide"> | null;
  answerBy: string;
  nights: OtherNight[];
};
export type OfferAnswer =
  { answer: "accept" } | { answer: "choose"; nightId: string } | { answer: "cancel" };

/* O BALCÃO: reservas, clientes, pagamento e presença */
export type CancelReason = "customer" | "sky" | "agency";
export type Attendance = "came" | "missed";
export type PaymentMethod = "pix" | "card" | "cash";
export type Payment = {
  amountCents: number;
  method: PaymentMethod;
  date: string;
  receivedBy: string;
};

export type DeskBooking = Booking & {
  code: string;
  customer: { id: string; name: string; email: string; phone: string | null };
  attendance: Attendance | null; // null: ninguém marcou
  payment: Payment | null;
  checkInOpen: boolean;
};
export type DeskBookingDetail = DeskBooking & {
  travelers: string[];
  guideNote: string | null;
  emergencyContact: { name: string; phone: string } | null;
  cancelledAt: string | null;
  cancelReason: CancelReason | null;
  cancellable: boolean;
  // Só enquanto o cliente não respondeu. expired: dá para enviar outro link
  reschedule: { from: string; answerBy: string; expired: boolean } | null;
  undonePayments: (Payment & { undoneAt: string; undoneBy: string })[];
};
export type Page<T> = { data: T[]; page: number; pageSize: number; total: number };

export type BookingsFilter = {
  search: string;
  period: "next" | "past" | "all";
  situation: "all" | "confirmed" | "waiting" | "to_check" | "cancelled";
  tour: string; // vazio: todos
};
export type CustomersFilter = { search: string; order: "name" | "newest" };

export type DeskCustomer = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  trips: number;
  missed: number;
  paidCents: number;
  lastTrip: string | null;
  nextTrip: string | null;
};
export type DeskCustomerDetail = DeskCustomer & {
  city: string | null;
  since: string;
  emergencyContact: { name: string; phone: string } | null;
  bookings: DeskBooking[];
};

// Quem já tem cadastro vai pelo id. Um cliente novo, pelos três dados
export type DeskNewBooking = NewBooking &
  ({ customerId: string } | { name: string; email: string; phone: string });

export type CheckIn =
  | { kind: "receive"; method: PaymentMethod }
  | { kind: "undo" }
  | { kind: "mark"; attendance: Attendance | null }
  | { kind: "cancel" | "link" };

/* O VIGIA DO CÉU */

export type Watches = {
  emailed: boolean; // false: o aviso aparece só em Mensagens
  data: (Pick<Night, "id" | "date" | "startsAt" | "sky"> & {
    tour: { slug: string; name: string };
  })[];
};

export type SkyChecked = {
  nights: number;
  alerts: number;
  improved: number;
  unavailable: number;
};

export type SkyOffice = {
  limit: number;
  checkedAt: string | null;
  late: boolean;
  emailed: boolean;
  risky: AgendaNight[];
  places: {
    name: string;
    days: { date: string; sky: NightSky; night: { id: string; tour: string } | null }[];
  }[];
  people: { id: string; name: string; role: "guide" | "owner"; byEmail: boolean }[];
  alerts: {
    id: string;
    date: string;
    score: number;
    people: number;
    night: { id: string; date: string; tour: string };
    to: string[];
  }[];
};

/* O TRABALHO DO GUIA */

export type NightLabel = { id: string; date: string; tour: string };
export type RealSky = "clear" | "some_clouds" | "many_clouds" | "closed";

// Dentro da página da noite
export type NightWork = {
  prep: { item: string; label: string; done: boolean }[];
  reportOpen: boolean; // a partir do início do passeio
  report: { sky: RealSky; seen: string; issue: string | null; author: string; date: string } | null;
  swap: { status: "waiting" | "refused"; guide: string; reason: string; date: string } | null;
};
export type NewReport = { sky: RealSky; seen: string; issue?: string };

// GET /v1/guide
export type GuideNight = AgendaNight & {
  durationMinutes: number;
  prep: { done: number; total: number };
  swapWaiting: boolean;
  skyAlert: boolean; // há gente reservada, e a nota está abaixo do limite da dona
};
export type GuideHome = { nights: GuideNight[]; toReport: NightLabel[] };

// GET /v1/guide/nights-done
export type NightsDone = {
  numbers: { nights: number; came: number; presence: number | null; toReport: number };
  data: {
    id: string;
    date: string;
    startsAt: string;
    tour: { slug: string; name: string };
    people: number;
    came: number;
    sky: RealSky | null; // null: falta o relatório
  }[];
};

// O financeiro. Todo valor conta pela data do passeio
export type FinancePeriod = "month" | "last_month" | "last_60_days" | "next_30_days";
export type Money = { receivedCents: number; toCheckCents: number; forecastCents: number };
export type FinanceWeek = Money & { from: string; to: string; current: boolean };
export type FinanceTour = Money & { slug: string; name: string; nights: number; people: number };
export type Finance = {
  period: { from: string; to: string };
  totals: Money & {
    toCheck: number;
    averageCents: number | null;
    nights: number;
    cancelledNights: number;
    bookings: number;
    cancelledBookings: number;
    missedPeople: number;
  };
  byTour: FinanceTour[];
  byMethod: { method: "pix" | "card" | "cash"; receivedCents: number; payments: number }[];
  weeks: FinanceWeek[];
};
