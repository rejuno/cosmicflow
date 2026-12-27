/*
 * A AGENDA DE EXEMPLO: a agência é fictícia, então as noites dela seguem uma semana fixa.
 * Regra pura: recebe o dia de hoje e diz quais noites deveriam existir.
 */
const MARINA = "marina@trilhaceleste.example";
const CAIO = "caio@trilhaceleste.example";
const BIA = "bia@trilhaceleste.example";

// Dias da semana: 0 = domingo, 6 = sábado
const WEEK: { tour: string; startTime: string; guides: Partial<Record<number, string>> }[] = [
  { tour: "observacao", startTime: "20:30", guides: { 4: CAIO, 5: CAIO, 6: CAIO } },
  { tour: "astrofoto", startTime: "21:00", guides: { 6: BIA } },
  // Na sexta o Caio já guia a observação, e o banco não aceita duas saídas dele na mesma noite
  { tour: "familia", startTime: "19:30", guides: { 0: CAIO, 5: MARINA } },
];

const NIGHTS_AHEAD = 30;
const ONE_DAY = 24 * 60 * 60 * 1000;

export interface PlannedNight {
  tour: string;
  guide: string; // e-mail
  date: string; // AAAA-MM-DD
  startsAt: Date;
}

// Quantas pessoas em cada reserva, noite após noite. Umas cheias, outras quase vazias
const GROUPS = [[4, 2], [3, 2], [2, 2, 1], [1], [4, 3, 2], [], [2, 2], [5], [2], [4, 1]];
const NIGHTS_WITH_BOOKINGS = 16;

// As reservas de exemplo, sempre as mesmas. customer: a posição na lista de clientes.
// Quem não cabe fica de fora. O visitante escolhe a noite antes de ter a cópia dele: o grupo de 2,
// que é o padrão do site, precisa caber em qualquer uma
const SEATS_LEFT = 2;
export function planBookings(nights: { seats: number }[], customers: number) {
  let turn = 0;
  return nights.slice(0, NIGHTS_WITH_BOOKINGS).flatMap(({ seats }, night) => {
    let free = seats - SEATS_LEFT;
    return (GROUPS[night % GROUPS.length] ?? []).flatMap((people) => {
      if (people > free) return [];
      free -= people;
      return [{ night, customer: turn++ % customers, people }];
    });
  });
}

// O que aconteceu em cada reserva que já passou: quase todas pagas, alguma falta. As duas mais
// novas ficam sem registro, para a dona ter o que conferir
const METHODS = ["pix", "card", "pix", "cash"] as const;
export function planOutcomes(count: number) {
  return Array.from({ length: count }, (_, i) => {
    if (i >= count - 2) return { attendance: null, method: null };
    if (i % 7 === 3) return { attendance: "missed" as const, method: null };
    return { attendance: "came" as const, method: METHODS[i % METHODS.length] ?? "pix" };
  });
}

// O que os guias contaram das noites que passaram. A mais nova de cada um fica por fazer
const SEEN = [
  { sky: "clear", seen: "Via Láctea inteira, Júpiter no telescópio e três meteoros." },
  { sky: "some_clouds", seen: "Órion e as Plêiades entre as nuvens. O grupo adorou as histórias." },
  {
    sky: "clear",
    seen: "Saturno bem nítido e o Cruzeiro do Sul no fim da noite.",
    issue: "Uma das lanternas vermelhas parou de funcionar.",
  },
  { sky: "many_clouds", seen: "Só as estrelas mais fortes. Compensamos com chá e mitologia." },
] as const;

// nights: da mais antiga para a mais nova
export function planReports<N extends { guideId: string }>(nights: N[]) {
  return nights.flatMap((night, i) => {
    const isNewest = !nights.slice(i + 1).some(({ guideId }) => guideId === night.guideId);
    const report = SEEN[i % SEEN.length];
    return isNewest || !report ? [] : [{ night, issue: null, ...report }];
  });
}

// A demonstração tem passado, para mostrar números, e sempre um grupo hoje: em qualquer dia da
// semana, quem entra como guia tem uma chegada para fazer
const DEMO_PAST_DAYS = 14;
export function planDemoNights(today: string): PlannedNight[] {
  const nights = planNights(today, DEMO_PAST_DAYS);
  if (nights.some(({ date, guide }) => date === today && guide === CAIO)) return nights;
  const startsAt = new Date(`${today}T20:30:00-03:00`);
  return [...nights, { tour: "observacao", guide: CAIO, date: today, startsAt }];
}

// As noites dos próximos 30 dias, contando hoje. daysBack: também as que já aconteceram
export function planNights(today: string, daysBack = 0): PlannedNight[] {
  const first = Date.parse(`${today}T00:00:00Z`) - daysBack * ONE_DAY;
  const days = NIGHTS_AHEAD + daysBack;
  return Array.from({ length: days }, (_, i) => new Date(first + i * ONE_DAY)).flatMap((day) => {
    const date = day.toISOString().slice(0, 10);
    return WEEK.flatMap(({ tour, startTime, guides }) => {
      const guide = guides[day.getUTCDay()];
      // O Brasil não tem mais horário de verão: Brasília é sempre UTC-3
      const startsAt = new Date(`${date}T${startTime}:00-03:00`);
      return guide ? [{ tour, guide, date, startsAt }] : [];
    });
  });
}
