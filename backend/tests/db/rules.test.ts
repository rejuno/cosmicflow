import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { clearDb, db } from "./testDb.ts";

// Estes testes falam direto com o banco, sem passar pelo servidor: provam que ele recusa
// o impossível mesmo que o código tenha um erro.

let caio: string;
let bia: string;
let tour: string;
let otherTour: string;
let place: string;

const TOUR = { summary: "Teste", priceCents: 18000, defaultSeats: 10, durationMinutes: 120 };

beforeEach(async () => {
  await clearDb();
  caio = (
    await db.user.create({ data: { name: "Caio", email: "caio@exemplo.com", role: "guide" } })
  ).id;
  bia = (await db.user.create({ data: { name: "Bia", email: "bia@exemplo.com", role: "guide" } }))
    .id;
  place = (
    await db.place.create({
      data: { slug: "vila", name: "Vila", city: "Vila, GO", latitude: -14.1, longitude: -47.5 },
    })
  ).id;
  tour = (await db.tour.create({ data: { ...TOUR, placeId: place, slug: "a", name: "A" } })).id;
  otherTour = (await db.tour.create({ data: { ...TOUR, placeId: place, slug: "b", name: "B" } }))
    .id;
});

afterAll(() => db.$disconnect());

function night(changes = {}) {
  return db.night.create({
    data: {
      tourId: tour,
      guideId: caio,
      nightDate: new Date("2027-01-15"),
      startsAt: new Date("2027-01-15T20:30:00-03:00"),
      seats: 10,
      ...changes,
    },
  });
}

describe("um guia tem só um passeio por noite", () => {
  it("recusa dois passeios do mesmo guia na mesma noite", async () => {
    await night();
    await expect(night({ tourId: otherTour })).rejects.toThrow(/unique constraint/i);
    expect(await db.night.count()).toBe(1);
  });

  it("recusa mesmo quando os dois pedidos chegam juntos", async () => {
    const results = await Promise.allSettled([night(), night({ tourId: otherTour })]);

    expect(results.map((r) => r.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await db.night.count()).toBe(1);
  });

  it("aceita guias diferentes na mesma noite", async () => {
    await night();
    await night({ tourId: otherTour, guideId: bia });
    expect(await db.night.count()).toBe(2);
  });

  it("uma noite cancelada libera o guia e o passeio", async () => {
    await night({ status: "cancelled" });
    await night();
    expect(await db.night.count()).toBe(2);
  });

  it("não deixa reabrir a noite cancelada se o guia já tem outra", async () => {
    const cancelled = await night({ status: "cancelled" });
    await night({ tourId: otherTour });
    await expect(
      db.night.update({ where: { id: cancelled.id }, data: { status: "open" } }),
    ).rejects.toThrow(/unique constraint/i);
  });
});

it("o mesmo passeio não se repete na mesma data, nem com outro guia", async () => {
  await night();
  await expect(night({ guideId: bia })).rejects.toThrow(/unique constraint/i);
});

describe("a data e o horário combinam", () => {
  it("um passeio à 1h da manhã é da noite anterior", async () => {
    await night({ startsAt: new Date("2027-01-16T01:00:00-03:00") });
    expect(await db.night.count()).toBe(1);
  });

  // O Prisma grava o horário sem dizer o fuso. Se o banco não estivesse em UTC, as 20h30
  // virariam 23h30, e ler pelo Prisma esconderia o erro. Por isso a pergunta é em SQL
  it("o horário guardado é o mesmo instante que foi enviado", async () => {
    await night({ startsAt: new Date("2027-01-15T20:30:00-03:00") });

    const rows = await db.$queryRaw<{ local: string }[]>`
      SELECT to_char("starts_at" AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD HH24:MI') AS local
      FROM "nights"`;

    expect(rows).toEqual([{ local: "2027-01-15 20:30" }]);
  });

  it("recusa um horário de outra noite", async () => {
    await expect(night({ startsAt: new Date("2027-01-16T20:30:00-03:00") })).rejects.toThrow(
      /nights_date_matches_start/,
    );
  });
});

describe("valores impossíveis", () => {
  it.each([0, 31, -1])("recusa noite com %i vagas", async (seats) => {
    await expect(night({ seats })).rejects.toThrow(/nights_seats_range/);
  });

  it.each([1, 30])("aceita noite com %i vagas", async (seats) => {
    await expect(night({ seats })).resolves.toMatchObject({ seats });
  });

  it.each([
    ["preço zero", { priceCents: 0 }, /tours_price_positive/],
    ["preço negativo", { priceCents: -100 }, /tours_price_positive/],
    ["31 vagas", { defaultSeats: 31 }, /tours_seats_range/],
    ["duração zero", { durationMinutes: 0 }, /tours_duration_positive/],
  ])("recusa passeio com %s", async (_, changes, rule) => {
    await expect(
      db.tour.create({ data: { ...TOUR, placeId: place, slug: "c", name: "C", ...changes } }),
    ).rejects.toThrow(rule);
  });

  it("recusa lugar fora do mapa", async () => {
    await expect(
      db.place.create({
        data: { slug: "x", name: "X", city: "X", latitude: -91, longitude: 0 },
      }),
    ).rejects.toThrow(/places_latitude_range/);
  });
});

describe("pessoas", () => {
  it("recusa dois cadastros com o mesmo e-mail", async () => {
    await expect(
      db.user.create({ data: { name: "Outro", email: "caio@exemplo.com" } }),
    ).rejects.toThrow(/unique constraint/i);
  });

  it("recusa e-mail com letra maiúscula, para não virar uma segunda conta", async () => {
    await expect(
      db.user.create({ data: { name: "Outro", email: "Caio@exemplo.com" } }),
    ).rejects.toThrow(/users_email_lowercase/);
  });

  it("quem se cadastra é cliente, a não ser que alguém diga o contrário", async () => {
    const user = await db.user.create({ data: { name: "Ana", email: "ana@exemplo.com" } });
    expect(user.role).toBe("customer");
  });
});

describe("nada fica solto", () => {
  it("recusa noite com um guia que não existe", async () => {
    await expect(night({ guideId: "00000000-0000-4000-8000-000000000000" })).rejects.toThrow(
      /foreign key/i,
    );
  });

  it("não deixa apagar um passeio que tem noites", async () => {
    await night();
    await expect(db.tour.delete({ where: { id: tour } })).rejects.toThrow(/foreign key/i);
  });
});
