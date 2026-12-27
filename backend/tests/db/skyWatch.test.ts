import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { seed } from "../../prisma/seed.ts";
import type { NightSky } from "../../src/schemas/catalog.ts";
import { clearDb, db, TEST_DATABASE_URL } from "./testDb.ts";

const SITE = "https://site.exemplo";
const JOB_SECRET = "segredo-do-robo-so-dos-testes-com-32-letras";
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.BETTER_AUTH_SECRET = "segredo-so-dos-testes-com-mais-de-32-letras";
process.env.ALLOWED_ORIGINS = SITE;

// O teste escolhe o céu. As noites sem nota escolhida ficam sem previsão
const forecast = vi.hoisted(() => ({ byDate: new Map<string, unknown>(), all: null as unknown }));
vi.mock("../../src/services/nightSky.ts", () => ({
  getNightSky: async (_lat: number, _lon: number, date: string) =>
    forecast.byDate.get(date) ?? forecast.all ?? { status: "unavailable" },
}));
const { default: app } = await import("../../src/app.ts");
const { getDb } = await import("../../src/lib/db.ts");
const { MAIN_WORKSPACE } = await import("../../src/lib/workspaces.ts");
const { checkSky, watchNight, stopWatching, listWatches } =
  await import("../../src/services/skyWatch.ts");
const { listMessages } = await import("../../src/services/messages.ts");
const { deliverMessages } = await import("../../src/services/courier.ts");

const DAY = 24 * 60 * 60 * 1000;
const available = (score: number): NightSky => ({
  status: "available",
  score,
  level: score >= 7 ? "good" : score >= 4 ? "fair" : "poor",
});
type Email = { to: string; subject: string; text: string };
let ip = 0;

beforeEach(async () => {
  ip++;
  process.env.JOB_SECRET = JOB_SECRET;
  forecast.byDate.clear();
  forecast.all = null;
  await clearDb();
  await db.workspace.update({
    where: { id: MAIN_WORKSPACE },
    data: { alertBelow: 4, skyCheckedAt: null },
  });
  await seed(db);
});
afterAll(async () => {
  await clearDb();
  await db.$disconnect();
  await getDb().$disconnect();
});

const send = (
  method: "get" | "post" | "put" | "delete",
  path: string,
  cookie: string[] = [],
  body: object = {},
) => {
  const agent = request(app);
  const call = agent[method](path)
    .set("X-Forwarded-For", `203.0.113.${ip}`)
    .set("Origin", SITE)
    .set("Cookie", cookie);
  return method === "get" ? call : call.send(body);
};
const cookiesOf = (res: request.Response) =>
  ((res.headers["set-cookie"] ?? []) as unknown as string[]).map((c) => c.split(";")[0] ?? "");
const enter = async (role: string, cookie: string[] = []) => {
  const fresh = cookiesOf(await send("post", "/v1/auth/demo", cookie, { role }));
  return fresh.some((c) => c.startsWith("trilha.demo=")) ? fresh : [...cookie, ...fresh];
};

// Uma noite daqui a 3 dias, com 4 vagas, e dois clientes. Ana já reservou 2
async function scene({ seats = 4 } = {}) {
  await db.night.deleteMany({ where: { workspaceId: MAIN_WORKSPACE } });
  const inMain = { workspaceId: MAIN_WORKSPACE };
  const tour = await db.tour.findFirstOrThrow({ where: inMain });
  const guide = await db.user.findFirstOrThrow({ where: { ...inMain, role: "guide" } });
  const owner = await db.user.findFirstOrThrow({ where: { ...inMain, role: "owner" } });
  const date = new Date(Date.now() + 3 * DAY).toISOString().slice(0, 10);
  const nightDate = new Date(date);
  const startsAt = new Date(nightDate.getTime() + 23 * 60 * 60 * 1000); // 20h em Brasília
  const night = await db.night.create({
    data: { tourId: tour.id, guideId: guide.id, seats, nightDate, startsAt },
  });
  const customer = (name: string) =>
    db.user.create({ data: { name, email: `${randomUUID()}@exemplo.com` } });
  const [ana, bia] = [await customer("Ana Teste"), await customer("Bia Teste")];
  const book = (customerId: string, people: number) =>
    db.booking.create({
      data: {
        customerId,
        nightId: night.id,
        people,
        unitPriceCents: 18000,
        idempotencyKey: randomUUID(),
      },
    });
  const booking = await book(ana.id, 2);
  const sky = (score: number) => forecast.byDate.set(date, available(score));
  return { night, tour, guide, owner, ana, bia, booking, book, sky };
}
const check = () => checkSky(MAIN_WORKSPACE);
const mail = (kind: "sky_alert" | "sky_improved") =>
  db.message.findMany({ where: { kind }, include: { user: true } });

describe("alerta de céu ruim (regra 6)", () => {
  it("rodar três vezes seguidas envia um aviso só, para a dona e para o guia da noite", async () => {
    const { sky, owner, guide } = await scene();
    sky(2.1);
    expect((await check()).alerts).toBe(1);
    expect((await check()).alerts).toBe(0);
    expect((await check()).alerts).toBe(0);
    const names = (await mail("sky_alert")).map(({ user }) => user.name).sort();
    expect(names).toEqual([owner.name, guide.name].sort());
  });

  it("cinco verificações ao mesmo tempo também enviam um aviso só", async () => {
    const { sky } = await scene();
    sky(2.1);
    const results = await Promise.all(Array.from({ length: 5 }, check));
    expect(results.reduce((sum, { alerts }) => sum + alerts, 0)).toBe(1);
    expect(await mail("sky_alert")).toHaveLength(2);
  });

  it("se a nota muda e continua baixa, avisa de novo", async () => {
    const { sky } = await scene();
    sky(2.1);
    await check();
    sky(1.4);
    expect((await check()).alerts).toBe(1);
  });

  it("não avisa sem reservas, com a nota no limite, sem previsão ou com a noite cancelada", async () => {
    const { sky, booking, night } = await scene();
    sky(4);
    expect((await check()).alerts).toBe(0);
    forecast.byDate.clear();
    expect(await check()).toMatchObject({ alerts: 0, unavailable: 1 });
    sky(1);
    await db.booking.update({
      where: { id: booking.id },
      data: { status: "cancelled", cancelledAt: new Date() },
    });
    expect((await check()).alerts).toBe(0);
    await db.booking.update({
      where: { id: booking.id },
      data: { status: "confirmed", cancelledAt: null },
    });
    await db.night.update({ where: { id: night.id }, data: { status: "cancelled" } });
    expect((await check()).alerts).toBe(0);
  });

  it("respeita o limite da dona e quem desligou o e-mail", async () => {
    const { sky, guide } = await scene();
    await db.workspace.update({ where: { id: MAIN_WORKSPACE }, data: { alertBelow: 6 } });
    await db.user.update({ where: { id: guide.id }, data: { notifyByEmail: false } });
    sky(5.5);
    expect((await check()).alerts).toBe(1);
    expect((await mail("sky_alert")).map(({ user }) => user.role)).toEqual(["owner"]);
  });

  it("o e-mail da dona leva à noite; o do guia, não", async () => {
    const { sky, night, owner, guide } = await scene();
    sky(2.1);
    await check();
    const sent: Email[] = [];
    await deliverMessages(db, async (email) => void sent.push(email));
    const to = (email: string) => sent.find((message) => message.to === email)?.text ?? "";
    expect(to(owner.email)).toContain("está em 2,1. Há 2 pessoas reservadas");
    expect(to(owner.email)).toContain(`/conta/noite?noite=${night.id}`);
    expect(to(guide.email)).not.toContain("/conta/noite");
  });

  it("noite cancelada antes do envio: o alerta não sai", async () => {
    const { sky, night } = await scene();
    sky(2.1);
    await check();
    await db.night.update({ where: { id: night.id }, data: { status: "cancelled" } });
    const sent: Email[] = [];
    await deliverMessages(db, async (email) => void sent.push(email));
    expect(sent).toEqual([]);
  });
});

describe("avisar se o céu melhorar (regra 9)", () => {
  const ask = (userId: string, nightId: string) => watchNight(MAIN_WORKSPACE, userId, nightId);

  it("avisa uma vez só, e a mensagem aparece no site", async () => {
    const { sky, bia, night, tour } = await scene();
    sky(2.1);
    expect((await ask(bia.id, night.id)).data).toMatchObject([{ id: night.id }]);
    await ask(bia.id, night.id); // o segundo clique não cria outro pedido
    expect((await check()).improved).toBe(0);
    sky(6.3);
    expect((await check()).improved).toBe(1);
    expect((await check()).improved).toBe(0);
    expect(await mail("sky_improved")).toHaveLength(1);
    const data = await listMessages(MAIN_WORKSPACE, bia.id);
    expect(data).toMatchObject([{ kind: "sky_improved" }]);
    expect(data[0]?.text).toContain("subiu de 2,1 para 6,3");
    expect(data[0]?.text).toContain(`/passeios/${tour.slug}?noite=`);
    expect((await listWatches(MAIN_WORKSPACE, bia.id)).data).toEqual([]);
  });

  it("noite lotada: quem não tem reserva espera uma vaga, e quem tem recebe", async () => {
    const { sky, ana, bia, night, booking } = await scene({ seats: 2 });
    sky(2.1);
    await ask(ana.id, night.id);
    await ask(bia.id, night.id);
    sky(8);
    expect((await check()).improved).toBe(1);
    expect((await mail("sky_improved")).map(({ userId }) => userId)).toEqual([ana.id]);
    await db.booking.update({
      where: { id: booking.id },
      data: { status: "cancelled", cancelledAt: new Date() },
    });
    expect((await check()).improved).toBe(1);
  });

  it("depois do aviso, se o céu piorar, dá para pedir de novo", async () => {
    const { sky, bia, night } = await scene();
    sky(2);
    await ask(bia.id, night.id);
    sky(8);
    await check();
    sky(1);
    await ask(bia.id, night.id);
    sky(7);
    expect((await check()).improved).toBe(1);
    expect(await mail("sky_improved")).toHaveLength(2);
  });

  it("quem desiste não recebe", async () => {
    const { sky, bia, night } = await scene();
    sky(2);
    await ask(bia.id, night.id);
    expect((await stopWatching(MAIN_WORKSPACE, bia.id, night.id)).data).toEqual([]);
    sky(8);
    expect((await check()).improved).toBe(0);
  });

  it("recusa céu bom, noite sem previsão e noite que não existe", async () => {
    const { sky, bia, night } = await scene();
    sky(4);
    await expect(ask(bia.id, night.id)).rejects.toMatchObject({ status: 409 });
    forecast.all = { status: "too_early" };
    forecast.byDate.clear();
    await expect(ask(bia.id, night.id)).rejects.toMatchObject({ status: 409 });
    forecast.all = null;
    await expect(ask(bia.id, night.id)).rejects.toMatchObject({ status: 503 });
    await expect(ask(bia.id, randomUUID())).rejects.toMatchObject({ status: 404 });
  });
});

describe("a tarefa do robô", () => {
  const run = (secret?: string) => {
    const call = request(app).post("/v1/jobs/sky-watch").set("X-Forwarded-For", `203.0.113.${ip}`);
    return secret === undefined ? call : call.set("Authorization", `Bearer ${secret}`);
  };

  it("sem o segredo certo, não entra", async () => {
    expect((await run()).status).toBe(401);
    expect((await run("")).status).toBe(401);
    expect((await run(`${JOB_SECRET}x`)).status).toBe(401);
  });

  it("sem segredo configurado, ou com um curto, a porta fica fechada para todos", async () => {
    process.env.JOB_SECRET = "";
    expect((await run("")).status).toBe(503);
    process.env.JOB_SECRET = "curto";
    expect((await run("curto")).status).toBe(503);
  });

  it("confere o céu, apaga as demonstrações vencidas e anota a hora", async () => {
    const { sky } = await scene();
    await enter("owner");
    await enter("owner");
    const [old] = await db.workspace.findMany({ where: { expiresAt: { not: null } } });
    await db.workspace.update({ where: { id: old!.id }, data: { expiresAt: new Date(0) } });
    forecast.all = available(8);
    sky(2.1);
    const { status, body } = await run(JOB_SECRET);
    expect(status).toBe(200);
    expect(body).toMatchObject({ alerts: 1, openDemos: 1 });
    expect(await db.workspace.findUnique({ where: { id: old!.id } })).toBeNull();
    const main = await db.workspace.findUniqueOrThrow({ where: { id: MAIN_WORKSPACE } });
    expect(Date.now() - main.skyCheckedAt!.getTime()).toBeLessThan(60_000);
  });

  it("sem previsão nenhuma, falha, e não diz que conferiu", async () => {
    await scene();
    expect((await run(JOB_SECRET)).status).toBe(503);
    const main = await db.workspace.findUniqueOrThrow({ where: { id: MAIN_WORKSPACE } });
    expect(main.skyCheckedAt).toBeNull();
  });
});

describe("a tela da dona", () => {
  it("na cópia dela: verifica, muda o limite e desliga alguém, com registro", async () => {
    forecast.all = available(3);
    const cookie = await enter("owner");
    const before = (await send("get", "/v1/agenda/sky", cookie)).body;
    expect(before).toMatchObject({ limit: 4, checkedAt: null, late: false, emailed: false });
    expect(before.risky.length).toBeGreaterThan(0);
    expect(before.places[0].days).toHaveLength(8);

    const { body: result } = await send("post", "/v1/agenda/sky/check", cookie);
    expect(result.alerts).toBe(before.risky.length);
    expect((await send("post", "/v1/agenda/sky/check", cookie)).body.alerts).toBe(0);
    const { body: after } = await send("get", "/v1/agenda/sky", cookie);
    expect(after.alerts[0].to).toContain("Marina Lopes");

    const limit = (value: number) => send("put", "/v1/agenda/sky/limit", cookie, { limit: value });
    expect((await limit(4.3)).status).toBe(400);
    expect((await limit(9.5)).status).toBe(400);
    const { body: lower } = await limit(2.5);
    expect(lower).toMatchObject({ limit: 2.5, risky: [] });
    const guide = lower.people.find((person: { role: string }) => person.role === "guide");
    const { body: off } = await send("put", `/v1/agenda/sky/people/${guide.id}`, cookie, {
      byEmail: false,
    });
    expect(off.people).toContainEqual({ ...guide, byEmail: false });
    const { body: activities } = await send("get", "/v1/activities", cookie);
    expect(activities.data.map((a: { text: string }) => a.text)).toEqual(
      expect.arrayContaining([
        "Mudou o limite do alerta de céu de 4 para 2,5",
        `Desligou os alertas de céu por e-mail de ${guide.name}`,
      ]),
    );
    // A cópia principal não mudou
    const main = await db.workspace.findUniqueOrThrow({ where: { id: MAIN_WORKSPACE } });
    expect(Number(main.alertBelow)).toBe(4);
  });

  it("visitante recebe 401; cliente e guia, 403; e só cliente pede o aviso", async () => {
    const customer = await enter("customer");
    const status = async (cookie: string[] | undefined) => [
      (await send("get", "/v1/agenda/sky", cookie)).status,
      (await send("post", "/v1/agenda/sky/check", cookie)).status,
      (await send("put", "/v1/agenda/sky/limit", cookie, { limit: 1 })).status,
      (await send("get", "/v1/watches", cookie)).status,
    ];
    expect(await status(undefined)).toEqual([401, 401, 401, 401]);
    // Trocar de papel encerra a sessão anterior: por isso, um de cada vez
    expect(await status(customer)).toEqual([403, 403, 403, 200]);
    expect(await status(await enter("guide"))).toEqual([403, 403, 403, 403]);
    expect((await status(await enter("owner"))).at(-1)).toBe(403);
  });

  it("o cliente não acompanha a noite de outra cópia", async () => {
    forecast.all = available(1);
    const cookie = await enter("customer");
    const other = await db.night.findFirstOrThrow({ where: { workspaceId: MAIN_WORKSPACE } });
    expect((await send("put", `/v1/watches/${other.id}`, cookie)).status).toBe(404);
    const mine = (await send("get", "/v1/me/nights", cookie)).body.data[0];
    expect((await send("put", `/v1/watches/${mine.id}`, cookie)).body.data).toMatchObject([
      { id: mine.id },
    ]);
    expect((await send("delete", `/v1/watches/${mine.id}`, cookie)).body.data).toEqual([]);
  });
});
