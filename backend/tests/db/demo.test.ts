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
const { findNights, findTours } = await import("../../src/lib/catalog.ts");
const { forWorkspace, MAIN_WORKSPACE } = await import("../../src/lib/workspaces.ts");
const { MAX_DEMOS } = await import("../../src/services/demo.ts");

const DAY = 24 * 60 * 60 * 1000;
// A cópia pode ter um grupo a mais hoje (planDemoNights): para comparar com a principal, só daqui a um dia
const TOMORROW = new Date(Date.now() + DAY);
type Role = "customer" | "guide" | "owner";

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
const enter = (role: Role, cookie: string[] = []) =>
  send("post", "/v1/auth/demo", cookie).send({ role });
const cookiesOf = (res: request.Response) =>
  ((res.headers["set-cookie"] ?? []) as unknown as string[]).map((c) => c.split(";")[0] ?? "");

// Um visitante novo: o cookie e o número da cópia dele
async function visitor(role: Role = "owner") {
  const res = await enter(role);
  expect(res.status).toBe(200);
  const cookie = cookiesOf(res);
  const copy = cookie.find((c) => c.startsWith("trilha.demo="))?.split("=")[1] ?? "";
  return { res, cookie, copy };
}

describe("entrar na demonstração", () => {
  it.each([
    ["customer", "Ana Souza", 403],
    ["guide", "Caio Reis", 403],
    ["owner", "Marina Lopes", 200],
  ] as const)("como %s, já com as permissões do papel", async (role, name, team) => {
    const { res, cookie } = await visitor(role);
    expect(res.body.user).toMatchObject({ name, role, twoFactor: false });
    const hours = (Date.parse(res.body.user.demoUntil) - Date.now()) / (DAY / 24);
    expect(hours).toBeGreaterThan(23.9);
    expect((await send("get", "/v1/me", cookie)).body.user).toEqual(res.body.user);
    expect((await send("get", "/v1/team", cookie)).status).toBe(team);
  });

  it("a cópia nasce completa, com equipe, passeios e noites", async () => {
    const { copy } = await visitor();
    const mine = forWorkspace(db, copy);
    const main = forWorkspace(db, MAIN_WORKSPACE);
    expect(await mine.user.count()).toBe(10); // a equipe, a cliente e quem já reservou
    expect(await mine.tour.count()).toBe(3);
    const ahead = { where: { startsAt: { gt: TOMORROW } } };
    expect(await mine.night.count(ahead)).toBe(await main.night.count(ahead));
    // Só a cópia tem passado, para mostrar pagamentos e presença
    expect(await mine.payment.count()).toBeGreaterThan(5);
    expect(await mine.booking.count({ where: { attendance: "missed" } })).toBeGreaterThan(0);
    expect(await main.booking.count()).toBe(0);
  });

  it("nada de uma pessoa de verdade vai para a cópia", async () => {
    await db.user.create({
      data: { name: "Pessoa Real", email: "real@exemplo.com", phone: "61911112222", role: "guide" },
    });
    const { cookie } = await visitor();
    expect((await send("get", "/v1/team", cookie)).text).not.toMatch(/Pessoa Real|61911112222/);
  });

  it("trocar de papel continua na mesma cópia, mesmo depois de sair", async () => {
    const { cookie, copy } = await visitor("customer");
    await send("post", "/v1/auth/sign-out", cookie);
    const back = await enter("guide", cookie);
    expect(back.body.user.role).toBe("guide");
    expect(cookiesOf(back)).toContain(`trilha.demo=${copy}`);

    const owner = await enter("owner", cookiesOf(back));
    expect((await send("get", "/v1/me", cookiesOf(back))).status).toBe(401); // a sessão de antes
    expect((await send("get", "/v1/me", cookiesOf(owner))).body.user.role).toBe("owner");
    expect(await db.workspace.count()).toBe(2); // a principal e a dele
  });

  it("nenhuma resposta mostra o número da cópia", async () => {
    const { res, cookie, copy } = await visitor();
    const team = await send("get", "/v1/team", cookie);
    expect(res.text + team.text).not.toContain(copy);
    const [first] = (res.headers["set-cookie"] as unknown as string[]).filter((c) =>
      c.startsWith("trilha.demo="),
    );
    expect(first).toMatch(/HttpOnly/);
  });

  it("recusa um papel inventado e um cookie inventado", async () => {
    expect((await enter("admin" as Role)).status).toBe(400);
    for (const id of [MAIN_WORKSPACE, "qualquer", "00000000-0000-4000-8000-000000000999"]) {
      const res = await enter("owner", [`trilha.demo=${id}`]);
      expect(cookiesOf(res)).not.toContain(`trilha.demo=${id}`);
      expect(res.body.user.demoUntil).toBeTruthy();
    }
  });
});

describe("uma cópia não enxerga a outra", () => {
  it("cada dona só vê a própria equipe, e o que muda em uma não aparece na outra", async () => {
    const a = await visitor();
    const b = await visitor();
    await forWorkspace(db, a.copy).user.updateMany({
      where: { role: "guide" },
      data: { name: "Guia Trocado" },
    });
    const names = async (cookie: string[]) =>
      (await send("get", "/v1/team", cookie)).body.data.map((p: { name: string }) => p.name);

    expect(await names(a.cookie)).toEqual(["Guia Trocado", "Guia Trocado", "Marina Lopes"]);
    expect(await names(b.cookie)).toEqual(["Bia Santos", "Caio Reis", "Marina Lopes"]);
  });

  it("o site público só mostra a principal, e cada cópia lê só o que é dela", async () => {
    const { copy } = await visitor();
    await forWorkspace(db, copy).tour.updateMany({ data: { priceCents: 100 } });
    const filter = { startsAfter: TOMORROW, skip: 0, take: 100 };

    const [mainTours, copyTours] = [await findTours(), await findTours(copy)];
    expect(mainTours.map((t) => t.priceCents)).not.toContain(100);
    expect(copyTours.map((t) => t.priceCents)).toEqual([100, 100, 100]);

    const [main, mine] = [await findNights(filter), await findNights(filter, copy)];
    expect(mine.total).toBe(main.total);
    const ids = new Set(main.nights.map((n) => n.id));
    expect(mine.nights.some((n) => ids.has(n.id))).toBe(false);
    expect((await send("get", "/v1/tours")).body.data).toHaveLength(3);
  });

  it("nem sabendo o id dá para ler, mudar ou apagar algo de outra cópia", async () => {
    const [a, b] = [await visitor(), await visitor()];
    const mine = forWorkspace(db, a.copy);
    const theirs = await forWorkspace(db, b.copy).night.findFirstOrThrow();
    const where = { id: theirs.id };

    expect(await mine.night.findUnique({ where })).toBeNull();
    expect(await mine.night.findMany({ where: { OR: [where, {}] } })).not.toContainEqual(theirs);
    await expect(mine.night.update({ where, data: { seats: 1 } })).rejects.toThrow();
    await expect(mine.night.delete({ where })).rejects.toThrow();
    expect((await mine.night.deleteMany({ where })).count).toBe(0);
    // Nem dizendo o número da outra cópia
    expect(await mine.night.count({ where: { workspaceId: b.copy } })).toBeGreaterThan(0);
    const { tourId, guideId, nightDate, startsAt } = theirs;
    const data = { tourId, guideId, nightDate, startsAt, seats: 5, workspaceId: b.copy };
    // Cancelada, para não bater antes na regra de um passeio por noite
    await expect(mine.night.create({ data: { ...data, status: "cancelled" } })).rejects.toThrow(
      /foreign key/i,
    );
    expect(await db.night.findUnique({ where })).toEqual(theirs);
  });

  it("um link de remarcação só aparece na cópia dele", async () => {
    const [a, b] = [await visitor(), await visitor()];
    const theirs = await forWorkspace(db, b.copy).booking.findFirstOrThrow();
    const link = {
      bookingId: theirs.id,
      fromNightId: theirs.nightId,
      tokenHash: "hash-de-teste",
      expiresAt: new Date(Date.now() + DAY),
    };
    const mine = forWorkspace(db, a.copy);
    await expect(mine.rescheduleLink.create({ data: link })).rejects.toThrow(/foreign key/i);
    await forWorkspace(db, b.copy).rescheduleLink.create({ data: link });
    expect(await mine.rescheduleLink.findMany()).toEqual([]);
  });

  it("alertas e pedidos de aviso do céu só aparecem na cópia deles", async () => {
    const { copy } = await visitor();
    const mine = forWorkspace(db, copy);
    const night = await mine.night.findFirstOrThrow();
    const person = await mine.user.findFirstOrThrow({ where: { role: "customer" } });
    await mine.skyAlert.create({ data: { nightId: night.id, score: 2, people: 1 } });
    await mine.skyWatch.create({
      data: { nightId: night.id, userId: person.id, scoreBefore: 2 },
    });
    const main = forWorkspace(db, MAIN_WORKSPACE);
    expect([await main.skyAlert.count(), await main.skyWatch.count()]).toEqual([0, 0]);
    expect([await mine.skyAlert.count(), await mine.skyWatch.count()]).toEqual([1, 1]);
    // Nem dá para pedir o aviso de uma noite de outra cópia
    await expect(
      main.skyWatch.create({ data: { nightId: night.id, userId: person.id, scoreBefore: 2 } }),
    ).rejects.toThrow();
  });

  it("o banco recusa uma noite que mistura duas cópias, mesmo sem passar pelo filtro", async () => {
    const [a, b] = [await visitor(), await visitor()];
    const night = await db.night.findFirstOrThrow({ where: { workspaceId: a.copy } });
    const other = await db.user.findFirstOrThrow({
      where: { workspaceId: b.copy, role: "guide" },
    });
    await expect(
      db.night.update({
        where: { id: night.id },
        data: { guideId: other.id, status: "cancelled" },
      }),
    ).rejects.toThrow(/foreign key/i);
  });

  it("uma operação que não sabe separar as cópias é recusada", async () => {
    const { copy } = await visitor();
    await expect(
      Promise.resolve().then(() => forWorkspace(db, copy).tour.groupBy({ by: ["slug"] })),
    ).rejects.toThrow(/separar as cópias/);
  });
});

describe("a cópia se apaga", () => {
  it("vencida, já não abre; no pedido de outra pessoa, some com tudo", async () => {
    const { cookie, copy } = await visitor();
    const other = await visitor();
    const main = await forWorkspace(db, MAIN_WORKSPACE).night.count();
    await db.workspace.update({ where: { id: copy }, data: { expiresAt: new Date() } });

    expect((await send("get", "/v1/me", cookie)).status).toBe(401);
    expect((await send("get", "/v1/team", cookie)).status).toBe(401);

    const fresh = await enter("owner", cookie); // recebe outra, novinha
    expect(cookiesOf(fresh)).not.toContain(`trilha.demo=${copy}`);
    const where = { workspaceId: copy };
    expect([
      await db.user.count({ where }),
      await db.tour.count({ where }),
      await db.night.count({ where }),
      await db.session.count({ where: { user: where } }),
    ]).toEqual([0, 0, 0, 0]);
    expect((await send("get", "/v1/me", other.cookie)).status).toBe(200);
    expect(await forWorkspace(db, MAIN_WORKSPACE).night.count()).toBe(main);
  });

  it("a principal não pode ganhar prazo, e uma demonstração não pode ficar sem", async () => {
    const { copy } = await visitor();
    const setExpiry = (id: string, expiresAt: Date | null) =>
      db.workspace.update({ where: { id }, data: { expiresAt } });
    await expect(setExpiry(MAIN_WORKSPACE, new Date())).rejects.toThrow(/only_main_is_permanent/);
    await expect(setExpiry(copy, null)).rejects.toThrow(/only_main_is_permanent/);
  });

  it("no limite de cópias abertas, recusa a próxima, mas quem já tem a sua continua", async () => {
    const { cookie } = await visitor("customer");
    const expiresAt = new Date(Date.now() + DAY);
    await db.workspace.createMany({ data: Array(MAX_DEMOS).fill({ expiresAt }) });
    expect((await enter("owner")).status).toBe(429);
    expect((await enter("owner", cookie)).status).toBe(200);
  });
});
