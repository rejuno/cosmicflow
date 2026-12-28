import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { seed } from "../../prisma/seed.ts";
import { addDays, agencyToday } from "../../src/domain/agencyDay.ts";
import { startOf } from "../../src/domain/newNights.ts";
import { clearDb, db, TEST_DATABASE_URL } from "./testDb.ts";

const SITE = "https://site.exemplo";
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.BETTER_AUTH_SECRET = "segredo-so-dos-testes-com-mais-de-32-letras";
process.env.ALLOWED_ORIGINS = SITE;
const { default: app } = await import("../../src/app.ts");
const { getDb } = await import("../../src/lib/db.ts");
const { forWorkspace } = await import("../../src/lib/workspaces.ts");
type Role = "customer" | "guide" | "owner";
type Method = "get" | "post" | "put" | "delete";

let ip = 0;
beforeEach(async () => {
  ip++;
  await clearDb();
  await seed(db);
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("sem internet"));
});
afterAll(async () => {
  await db.$disconnect();
  await getDb().$disconnect();
});

const send = (method: Method, path: string, cookie: string[] = []) => {
  const agent = request(app);
  const call = agent[method](path);
  return call.set("X-Forwarded-For", `198.51.100.${ip}`).set("Origin", SITE).set("Cookie", cookie);
};
const enter = async (role: Role, cookie: string[] = []) => {
  const res = await send("post", "/v1/auth/demo", cookie).send({ role });
  return ((res.headers["set-cookie"] ?? []) as unknown as string[]).map(
    (c) => c.split(";")[0] ?? "",
  );
};

// O Caio e a Marina na mesma cópia, cada um no seu navegador. Longe das noites de exemplo
const FAR = addDays(agencyToday(new Date()), 100);
async function scene() {
  const guide = await enter("guide");
  const copy = guide.find((c) => c.startsWith("trilha.demo="))?.split("=")[1] ?? "";
  const owner = await enter("owner", [`trilha.demo=${copy}`]);
  const mine = forWorkspace(db, copy);
  const people = await mine.user.findMany();
  const idOf = (name: string) => people.find((person) => person.name === name)!.id;
  const tour = await mine.tour.findFirstOrThrow({ where: { slug: "astrofoto" } });
  const open = (guideId: string, startsAt = startOf(FAR, "20:30"), date = FAR) =>
    mine.night.create({
      data: { tourId: tour.id, guideId, nightDate: new Date(date), startsAt, seats: 10 },
    });
  const caio = idOf("Caio Reis");
  const bia = idOf("Bia Santos");
  const night = await open(caio);
  // Uma noite que já passou, com uma reserva. As de exemplo saem do caminho
  const past = async (daysAgo: number) => {
    const day = addDays(agencyToday(new Date()), -daysAgo);
    await mine.night.updateMany({
      where: { nightDate: new Date(day) },
      data: { status: "cancelled" },
    });
    const old = await open(caio, startOf(day, "19:00"), day);
    const booking = await mine.booking.findFirstOrThrow({ where: { attendance: null } });
    await mine.booking.update({ where: { id: booking.id }, data: { nightId: old.id } });
    return { ...old, day, bookingId: booking.id, path: `/v1/agenda/nights/${old.id}` };
  };
  const path = `/v1/agenda/nights/${night.id}`;
  const change = (body: object) =>
    send("put", path, owner).send({ guideId: caio, time: "20:30", seats: 10, ...body });
  const messages = async () =>
    (await mine.message.findMany({ orderBy: { createdAt: "asc" } })).map(({ kind, userId }) => [
      kind,
      people.find(({ id }) => id === userId)!.name.split(" ")[0],
    ]);
  const kinds = async () =>
    (await mine.auditLog.findMany({ orderBy: { createdAt: "asc" } })).map(({ kind }) => kind);
  return { guide, owner, copy, mine, caio, bia, night, past, path, open, change, messages, kinds };
}
const REASON = { reason: "Tenho uma consulta neste dia" };

describe("quem pode", () => {
  it("sem login, 401. Cliente, 403. O guia, só nas noites dele", async () => {
    const s = await scene();
    const other = await s.open(s.bia, startOf(addDays(FAR, 1), "20:30"), addDays(FAR, 1));
    const customer = await enter("customer");
    const nightRoutes: [Method, string, object?][] = [
      ["get", ""],
      ["put", "/prep", { item: "radio", done: true }],
      ["put", "/report", { sky: "clear", seen: "Via Láctea inteira" }],
      ["post", "/swap", REASON],
      ["delete", "/swap"],
    ];
    for (const [method, end, body] of nightRoutes) {
      const path = `/v1/agenda/nights/${other.id}${end}`;
      expect([end, (await send(method, path).send(body)).status]).toEqual([end, 401]);
      expect([end, (await send(method, path, customer).send(body)).status]).toEqual([end, 403]);
      expect([end, (await send(method, path, s.guide).send(body)).status]).toEqual([end, 403]);
    }
    for (const end of ["", "/nights-done", "/days-off"]) {
      expect((await send("get", `/v1/guide${end}`)).status).toBe(401);
      expect((await send("get", `/v1/guide${end}`, customer)).status).toBe(403);
      expect((await send("get", `/v1/guide${end}`, s.owner)).status).toBe(403);
    }
    expect((await send("post", `${s.path}/swap/refuse`, s.guide)).status).toBe(403);
    expect((await send("get", s.path, s.guide)).status).toBe(200);
    // O material e o relatório são de quem guia, não da dona
    const item = { item: "radio", done: true };
    expect((await send("put", `${s.path}/prep`, s.owner).send(item)).status).toBe(403);
  });

  it("uma cópia não vê a noite, nem as folgas, de outra", async () => {
    const [a, b] = [await scene(), await scene()];
    await send("put", `/v1/guide/days-off/${addDays(FAR, 1)}`, b.guide);
    expect((await send("get", b.path, a.guide)).status).toBe(404);
    expect((await send("post", `${b.path}/swap`, a.guide).send(REASON)).status).toBe(404);
    expect((await send("get", "/v1/guide/days-off", a.guide)).body.data).toEqual([]);
    expect(await a.mine.dayOff.count()).toBe(0);
  });
});

describe("o início e as noites feitas", () => {
  it("mostra só as noites dele, com o material, e o que falta relatar", async () => {
    const s = await scene();
    await send("put", `${s.path}/prep`, s.guide).send({ item: "tripod", done: true });
    const { nights, toReport } = (await send("get", "/v1/guide", s.guide)).body;
    expect(nights.every((n: { guide: { id: string } }) => n.guide.id === s.caio)).toBe(true);
    expect(nights.find((n: { id: string }) => n.id === s.night.id)).toMatchObject({
      prep: { done: 1, total: 8 },
      swapWaiting: false,
    });
    expect(toReport.length).toBeLessThanOrEqual(1);
    const done = (await send("get", "/v1/guide/nights-done", s.guide)).body;
    expect(done.numbers.nights).toBe(done.data.length);
    // A mais nova dos dados de exemplo. À noite, o passeio de hoje já começou e entra também
    const today = agencyToday(new Date());
    const tonight = done.data.filter(({ date }: { date: string }) => date === today);
    expect(done.numbers.toReport).toBe(1 + tonight.length);
  });
});

describe("a página da noite", () => {
  it("o guia vê telefone, mas nunca o e-mail. Dois dias depois, nem o telefone", async () => {
    const s = await scene();
    const read = async (path: string, cookie: string[]) => (await send("get", path, cookie)).body;
    const recent = await read((await s.past(1)).path, s.guide);
    expect(recent.bookings[0].customer.phone).toBeTruthy();
    expect(JSON.stringify(recent)).not.toContain("@");
    const { path } = await s.past(2);
    expect((await read(path, s.guide)).bookings[0].customer.phone).toBeNull();
    expect((await read(path, s.owner)).bookings[0].customer.phone).toBeTruthy();
  });

  it("marcar a chegada de novo não muda nem registra duas vezes", async () => {
    const s = await scene();
    const { bookingId } = await s.past(1);
    const mark = () =>
      send("put", `/v1/guide/bookings/${bookingId}/attendance`, s.guide).send({
        attendance: "came",
      });
    expect((await mark()).body.bookings[0].attendance).toBe("came");
    expect((await mark()).status).toBe(200);
    expect(await s.kinds()).toEqual(["attendance_marked"]);
  });

  it("o relatório só abre depois do início. Corrigir muda o mesmo", async () => {
    const s = await scene();
    const report = (path: string, body: object) =>
      send("put", `${path}/report`, s.guide).send({ sky: "clear", seen: "Via Láctea", ...body });
    expect((await report(s.path, {})).status).toBe(409);
    expect((await report(s.path, { seen: "oi" })).status).toBe(400);

    const { path, id } = await s.past(1);
    expect((await report(path, { issue: "  " })).body.work.report).toMatchObject({ issue: null });
    const fixed = await report(path, { sky: "closed", issue: "Lanterna quebrada" });
    expect(fixed.body.work.report).toMatchObject({ sky: "closed", author: "Caio Reis" });
    expect(await s.mine.nightReport.count({ where: { nightId: id } })).toBe(1);
    expect(await s.kinds()).toEqual(["report_sent", "report_sent"]);
    // Começou: o material e a troca ficaram para trás
    const late = send("put", `${path}/prep`, s.guide).send({ item: "radio", done: true });
    expect((await late).status).toBe(409);
    expect((await send("post", `${path}/swap`, s.guide).send(REASON)).status).toBe(409);
  });

  it("o que o guia contou chega à visão geral da dona", async () => {
    const s = await scene();
    const { id, day, path } = await s.past(1);
    await send("put", `${path}/report`, s.guide).send({
      sky: "clear",
      seen: "Via Láctea inteira",
      issue: "O portão emperrou",
    });
    const { issues } = (await send("get", "/v1/agenda/overview", s.owner)).body;
    expect(issues).toContainEqual({
      guide: "Caio Reis",
      text: "O portão emperrou",
      night: { id, date: day, tour: "Astrofotografia da Via Láctea" },
    });
  });
});

describe("a troca de guia (regra 16)", () => {
  it("escolher outra pessoa aceita: avisa os dois, e a noite sai da agenda dele", async () => {
    const s = await scene();
    const asked = await send("post", `${s.path}/swap`, s.guide).send(REASON);
    expect(asked.body.work.swap).toMatchObject({ status: "waiting", guide: "Caio Reis" });
    expect(asked.body.guide.name).toBe("Caio Reis"); // continua dele
    const { swaps } = (await send("get", "/v1/agenda/overview", s.owner)).body;
    expect(swaps.map((swap: { guide: string }) => swap.guide)).toContain("Caio Reis");

    expect((await s.change({ guideId: s.bia })).body.night.work.swap).toBeNull();
    expect(await s.messages()).toEqual([
      ["swap_requested", "Marina"],
      ["swap_accepted", "Caio"],
      ["night_assigned", "Bia"],
    ]);
    expect((await send("get", s.path, s.guide)).status).toBe(403);
    // O motivo pode falar da vida dele, e o registro não se apaga
    const log = JSON.stringify(await s.mine.auditLog.findMany());
    expect(log).not.toContain("consulta");
  });

  it("dois pedidos juntos viram um", async () => {
    const s = await scene();
    const ask = () => send("post", `${s.path}/swap`, s.guide).send(REASON);
    const answers = await Promise.all([ask(), ask(), ask()]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 409, 409]);
    expect(await s.mine.swapRequest.count({ where: { nightId: s.night.id } })).toBe(1);
    expect(await s.messages()).toEqual([["swap_requested", "Marina"]]);
  });

  it("a dona mantém, e ele pode pedir de novo. Desistir não avisa ninguém", async () => {
    const s = await scene();
    await send("post", `${s.path}/swap`, s.guide).send(REASON);
    const kept = await send("post", `${s.path}/swap/refuse`, s.owner);
    expect(kept.body.work.swap.status).toBe("refused");
    expect((await send("post", `${s.path}/swap/refuse`, s.owner)).status).toBe(409);
    await send("post", `${s.path}/swap`, s.guide).send(REASON);
    expect((await send("delete", `${s.path}/swap`, s.guide)).body.work.swap).toBeNull();
    expect((await send("delete", `${s.path}/swap`, s.guide)).status).toBe(409);
    expect(await s.kinds()).toEqual([
      "swap_requested",
      "swap_refused",
      "swap_requested",
      "swap_withdrawn",
    ]);
    expect((await s.messages()).filter(([, who]) => who === "Caio")).toEqual([
      ["swap_refused", "Caio"],
    ]);
  });

  it("cancelar a noite fecha o pedido", async () => {
    const s = await scene();
    await send("post", `${s.path}/swap`, s.guide).send(REASON);
    await send("post", `${s.path}/cancel`, s.owner).send({ reason: "rain" });
    const swap = await s.mine.swapRequest.findFirstOrThrow({ where: { nightId: s.night.id } });
    expect(swap.outcome).toBe("night_cancelled");
    expect(await s.messages()).toContainEqual(["night_updated", "Caio"]);
  });

  it("sem pedido, a mudança da dona avisa os guias. Mudar só as vagas, não", async () => {
    const s = await scene();
    await s.change({ seats: 8 });
    expect(await s.messages()).toEqual([]);
    await s.change({ time: "21:00" });
    await s.change({ time: "21:30" }); // o aviso que não saiu dá lugar ao novo
    expect(await s.messages()).toEqual([["night_updated", "Caio"]]);
    await s.change({ guideId: s.bia, time: "21:30" });
    expect((await s.messages()).sort()).toEqual([
      ["night_assigned", "Bia"],
      ["night_updated", "Caio"],
    ]);
  });

  it("quando o próprio guia cancela, ele não recebe aviso", async () => {
    const s = await scene();
    await send("post", `${s.path}/cancel`, s.guide).send({ reason: "rain" });
    expect(await s.messages()).toEqual([]);
  });
});

describe("a folga (regra 16)", () => {
  const free = addDays(FAR, 2);
  const mark = (cookie: string[], date: string) =>
    send("put", `/v1/guide/days-off/${date}`, cookie);

  it("marca, repete sem duplicar e tira. No dia de um passeio, recusa", async () => {
    const s = await scene();
    expect((await mark(s.guide, free)).body.data).toEqual([free]);
    expect((await mark(s.guide, free)).body.data).toEqual([free]);
    const busy = await mark(s.guide, FAR);
    expect(busy.status).toBe(409);
    expect(busy.body.error).toContain("peça a troca");
    expect((await mark(s.guide, agencyToday(new Date()))).status).toBe(400);
    expect((await mark(s.guide, "2027-02-30")).status).toBe(400);
    expect((await send("delete", `/v1/guide/days-off/${free}`, s.guide)).body.data).toEqual([]);
    expect(await s.kinds()).toEqual(["day_off_marked", "day_off_removed"]);
  });

  it("de folga, a pessoa não recebe noite nova nem a de outra", async () => {
    const s = await scene();
    const bia = await s.mine.user.findFirstOrThrow({ where: { id: s.bia } });
    await s.mine.dayOff.create({ data: { guideId: bia.id, date: new Date(FAR) } });
    const given = await s.change({ guideId: s.bia });
    expect(given.status).toBe(409);
    expect(given.body.error).toContain("folga");
    const body = { tour: "familia", guideId: s.bia, date: FAR, time: "20:30", seats: 5 };
    const open = (weeks: number) =>
      send("post", "/v1/agenda/nights", s.owner).send({ ...body, weeks });
    expect((await open(1)).body.error).toBe("Quem guia marcou folga nesta noite");
    expect((await open(2)).body).toEqual({
      created: [addDays(FAR, 7)],
      skipped: [{ date: FAR, reason: "guide_day_off" }],
    });
  });

  it("folga e noite nova ao mesmo tempo: só uma entra", async () => {
    const s = await scene();
    const body = { tour: "familia", guideId: s.caio, date: free, time: "20:30", seats: 5 };
    await Promise.all([mark(s.guide, free), send("post", "/v1/agenda/nights", s.owner).send(body)]);
    const where = { guideId: s.caio };
    const nights = await s.mine.night.count({ where: { ...where, nightDate: new Date(free) } });
    expect(nights + (await s.mine.dayOff.count({ where }))).toBe(1);
  });
});
