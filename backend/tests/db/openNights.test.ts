import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { seed } from "../../prisma/seed.ts";
import { clearDb, db, TEST_DATABASE_URL } from "./testDb.ts";

const SITE = "https://site.exemplo";
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.BETTER_AUTH_SECRET = "segredo-so-dos-testes-com-mais-de-32-letras";
process.env.ALLOWED_ORIGINS = SITE;
const { default: app } = await import("../../src/app.ts");
const { getDb } = await import("../../src/lib/db.ts");
const { forWorkspace } = await import("../../src/lib/workspaces.ts");
const { addDays, agencyToday } = await import("../../src/domain/agencyDay.ts");
type Role = "customer" | "guide" | "owner";

const NIGHTS = "/v1/agenda/nights";
// Depois das noites de exemplo, que vão até 30 dias: a agenda aqui está vazia
const FIRST = addDays(agencyToday(new Date()), 40);
const week = (n: number) => addDays(FIRST, n * 7);

let ip = 0;
beforeEach(async () => {
  ip++;
  await clearDb();
  await seed(db);
});
afterAll(async () => {
  await db.$disconnect();
  await getDb().$disconnect();
});

const send = (method: "get" | "post", path: string, cookie: string[] = []) =>
  (method === "get" ? request(app).get(path) : request(app).post(path))
    .set("X-Forwarded-For", `192.0.2.${ip}`)
    .set("Origin", SITE)
    .set("Cookie", cookie);

async function visitor(role: Role = "owner") {
  const res = await send("post", "/v1/auth/demo").send({ role });
  const cookie = (res.headers["set-cookie"] as unknown as string[]).map(
    (c) => c.split(";")[0] ?? "",
  );
  const copy = cookie.find((c) => c.startsWith("trilha.demo="))?.split("=")[1] ?? "";
  const mine = forWorkspace(db, copy);
  const people = await mine.user.findMany({ select: { id: true, name: true } });
  const idOf = (name: string) => people.find((p) => p.name === name)!.id;
  const form = { tour: "observacao", guideId: idOf("Caio Reis"), date: FIRST, time: "20:30" };
  return { cookie, mine, idOf, body: { ...form, seats: 10, weeks: 1 } };
}

describe("quem abre uma noite", () => {
  it("só a dona. O guia recebe 403, até com o pedido certo, e nada é gravado", async () => {
    expect((await send("post", NIGHTS).send({})).status).toBe(401);
    for (const role of ["guide", "customer"] as const) {
      const { cookie, mine, body } = await visitor(role);
      const before = await mine.night.count();
      expect((await send("post", NIGHTS, cookie).send(body)).status).toBe(403);
      expect((await send("get", "/v1/agenda/options", cookie)).status).toBe(403);
      expect(await mine.night.count()).toBe(before);
    }
  });

  it("um pedido vindo de outro site é recusado", async () => {
    const { cookie, body } = await visitor();
    const res = await send("post", NIGHTS, cookie)
      .set("Origin", "https://outro.exemplo")
      .send(body);
    expect(res.status).toBe(403);
  });

  it("não aceita guia de outra cópia, cliente, nem quem perdeu o acesso", async () => {
    const [a, b] = [await visitor(), await visitor()];
    await a.mine.user.update({ where: { id: a.idOf("Bia Santos") }, data: { active: false } });
    for (const guideId of [b.body.guideId, a.idOf("Ana Souza"), a.idOf("Bia Santos")]) {
      const res = await send("post", NIGHTS, a.cookie).send({ ...a.body, guideId });
      expect(res.status).toBe(400);
      expect(res.body.details).toHaveProperty("guideId");
    }
  });
});

describe("abrir e repetir", () => {
  it("abre a noite, e ela aparece para os clientes na mesma hora", async () => {
    const { cookie, body } = await visitor();
    const res = await send("post", NIGHTS, cookie).send({ ...body, seats: 7 });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ created: [FIRST], skipped: [] });

    const list = await send("get", `/v1/me/nights?from=${FIRST}`, cookie);
    expect(list.body.data).toMatchObject([
      {
        date: FIRST,
        startsAt: `${FIRST}T23:30:00.000Z`,
        freeSeats: 7,
        guide: { name: "Caio Reis" },
      },
    ]);
  });

  it("em 4 semanas com o guia ocupado em uma, cria 3 e diz qual pulou", async () => {
    const { cookie, mine, body } = await visitor();
    await send("post", NIGHTS, cookie).send({ ...body, tour: "familia", date: week(2) });

    const res = await send("post", NIGHTS, cookie).send({ ...body, weeks: 4 });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      created: [week(0), week(1), week(3)],
      skipped: [{ date: week(2), reason: "guide_busy" }],
    });
    const tour = { slug: "observacao" };
    const where = { nightDate: { gte: new Date(FIRST) }, tour };
    expect(await mine.night.count({ where })).toBe(3);
  });

  it("pula a data em que o passeio já tem saída com outra pessoa", async () => {
    const { cookie, body, idOf } = await visitor();
    await send("post", NIGHTS, cookie).send(body);
    const other = { ...body, guideId: idOf("Bia Santos"), weeks: 2 };
    expect((await send("post", NIGHTS, cookie).send(other)).body).toEqual({
      created: [week(1)],
      skipped: [{ date: FIRST, reason: "tour_repeated" }],
    });
  });

  it("se nada entrou, responde 409. Uma noite cancelada não ocupa a data", async () => {
    const { cookie, mine, body } = await visitor();
    await send("post", NIGHTS, cookie).send(body);
    const again = await send("post", NIGHTS, cookie).send(body);
    expect(again.status).toBe(409);
    expect(again.body.error).toMatch(/já tem um passeio nesta noite/);

    const where = { nightDate: new Date(FIRST) };
    await mine.night.updateMany({ where, data: { status: "cancelled" } });
    expect((await send("post", NIGHTS, cookie).send(body)).status).toBe(201);
  });

  it("dois pedidos iguais ao mesmo tempo não duplicam nenhuma noite", async () => {
    const { cookie, mine, body } = await visitor();
    const both = await Promise.all(
      [1, 2].map(() => send("post", NIGHTS, cookie).send({ ...body, weeks: 6 })),
    );
    const created = both.flatMap((res) => (res.body.created ?? []) as string[]);
    expect(created.sort()).toEqual([0, 1, 2, 3, 4, 5].map(week));
    expect(await mine.night.count({ where: { nightDate: { gte: new Date(FIRST) } } })).toBe(6);
  });

  it.each([
    ["seats", 31],
    ["seats", 0],
    ["weeks", 13],
    ["time", "08:30"],
    ["time", ""],
    ["date", "2027-02-30"],
    ["date", "2020-01-01"],
    ["tour", "marte"],
  ])("recusa %s = %s, e diz qual campo", async (field, value) => {
    const { cookie, body } = await visitor();
    const res = await send("post", NIGHTS, cookie).send({ ...body, [field]: value });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.details)).toEqual([field]);
  });
});

it("o formulário já vem com o horário, as vagas e o guia de costume", async () => {
  const { cookie, idOf } = await visitor();
  const { body } = await send("get", "/v1/agenda/options", cookie);
  expect(body.guides.map((g: { name: string }) => g.name)).toEqual([
    "Bia Santos",
    "Caio Reis",
    "Marina Lopes",
  ]);
  expect(body.tours).toContainEqual({
    slug: "astrofoto",
    name: "Astrofotografia da Via Láctea",
    defaultSeats: 6,
    time: "21:00",
    guideId: idOf("Bia Santos"),
  });
});
