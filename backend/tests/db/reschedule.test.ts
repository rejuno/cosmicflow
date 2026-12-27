import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { seed } from "../../prisma/seed.ts";
import { clearDb, db, TEST_DATABASE_URL } from "./testDb.ts";

const SITE = "https://site.exemplo";
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.BETTER_AUTH_SECRET = "segredo-so-dos-testes-com-mais-de-32-letras";
process.env.ALLOWED_ORIGINS = SITE;
const { default: app } = await import("../../src/app.ts");
const { getDb } = await import("../../src/lib/db.ts");
const { cancelNight, answerOffer, expireLinks, nextExpiry } =
  await import("../../src/lib/reschedule.ts");
const { MAIN_WORKSPACE } = await import("../../src/lib/workspaces.ts");
const { deliverMessages } = await import("../../src/services/courier.ts");
type Role = "customer" | "guide" | "owner";
type Email = { to: string; subject: string; text: string };

const DAY = 24 * 60 * 60 * 1000;
const inDays = (n: number) => new Date(Date.now() + n * DAY);
let ip = 0;

beforeEach(async () => {
  ip++;
  await clearDb();
  await seed(db);
  // A previsão não importa aqui, e os testes não saem para a internet
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("sem internet"));
});
afterAll(async () => {
  await clearDb(); // sem mensagens esperando: o carteiro de outro arquivo não as acharia
  await db.$disconnect();
  await getDb().$disconnect();
});

const send = (method: "get" | "post", path: string, cookie: string[] = []) => {
  const agent = request(app);
  const call = method === "get" ? agent.get(path) : agent.post(path);
  return call.set("X-Forwarded-For", `198.51.100.${ip}`).set("Origin", SITE).set("Cookie", cookie);
};
const cookiesOf = (res: request.Response) =>
  ((res.headers["set-cookie"] ?? []) as unknown as string[]).map((c) => c.split(";")[0] ?? "");
const enter = async (role: Role, cookie: string[] = []) =>
  cookiesOf(await send("post", "/v1/auth/demo", cookie).send({ role }));

// Um cenário na cópia principal: duas noites do mesmo passeio, uma de outro, e dois clientes
async function scene({ targetSeats = 6 } = {}) {
  await db.booking.deleteMany({ where: { workspaceId: MAIN_WORKSPACE } });
  const tours = await db.tour.findMany({
    where: { workspaceId: MAIN_WORKSPACE },
    orderBy: { slug: "asc" },
  });
  const guide = await db.user.findFirstOrThrow({
    where: { workspaceId: MAIN_WORKSPACE, role: "guide" },
  });
  const owner = await db.user.findFirstOrThrow({
    where: { workspaceId: MAIN_WORKSPACE, role: "owner" },
  });
  const night = (tourId: string, days: number, seats: number) => {
    const nightDate = new Date(inDays(days).toISOString().slice(0, 10));
    const startsAt = new Date(nightDate.getTime() + 23 * 60 * 60 * 1000); // 20h em Brasília
    return db.night.create({ data: { tourId, guideId: guide.id, seats, nightDate, startsAt } });
  };
  // Longe das noites de exemplo, que vão até 60 dias
  const from = await night(tours[0]!.id, 100, 10);
  const to = await night(tours[0]!.id, 107, targetSeats);
  const other = await night(tours[1]!.id, 108, 10);
  const customer = (name: string) =>
    db.user.create({ data: { name, email: `${randomUUID()}@exemplo.com` } });
  const [ana, bia] = [await customer("Ana Teste"), await customer("Bia Teste")];
  const book = (customerId: string, nightId: string, people: number) =>
    db.booking.create({
      data: { customerId, nightId, people, unitPriceCents: 18000, idempotencyKey: randomUUID() },
    });
  const first = await book(ana.id, from.id, 4);
  const second = await book(bia.id, from.id, 2);
  const actor = {
    id: owner.id,
    role: "owner" as const,
    twoFactor: true,
    demoUntil: null,
  } as Parameters<typeof cancelNight>[0]["actor"];
  const cancel = (moveTo?: string, now?: Date) =>
    cancelNight({ workspaceId: MAIN_WORKSPACE, actor, id: from.id, reason: "sky", moveTo }, now);
  const key = { workspaceId: MAIN_WORKSPACE, bookingId: first.id };
  const read = (id: string) => db.booking.findUniqueOrThrow({ where: { id } });
  return { from, to, other, ana, bia, first, second, actor, guide, cancel, key, read, book };
}

// O aviso ao guia tem os testes dele, em fieldWork.test.ts
const isForGuide = (subject: string) => subject.startsWith("Noite cancelada");
async function deliver(now = new Date()): Promise<Email[]> {
  const sent: Email[] = [];
  await deliverMessages(db, async (email) => void sent.push(email), now);
  return sent.filter(({ subject }) => !isForGuide(subject));
}
const codeIn = ({ text }: Email) => /remarcar#codigo=([\w-]+)/.exec(text)?.[1] ?? "";
const linkCodeFor = async (emails: Email[], userEmail: string) =>
  codeIn(emails.find(({ to }) => to === userEmail)!);

describe("mover o grupo", () => {
  it("guarda as vagas na noite nova e avisa cada cliente", async () => {
    const s = await scene();
    expect(await s.cancel(s.to.id)).toEqual({ status: "done", notified: 2 });
    for (const { id } of [s.first, s.second]) {
      expect(await s.read(id)).toMatchObject({ nightId: s.to.id, status: "awaiting_customer" });
    }
    expect(await db.night.findUniqueOrThrow({ where: { id: s.from.id } })).toMatchObject({
      status: "cancelled",
      cancelReason: "sky",
    });
    const emails = await deliver();
    expect(emails.map(({ to }) => to).sort()).toEqual([s.ana.email, s.bia.email].sort());
  });

  it("6 pessoas em 5 vagas: recusa, e nada muda", async () => {
    const s = await scene({ targetSeats: 5 });
    expect(await s.cancel(s.to.id)).toMatchObject({ status: "refused", reason: "target_full" });
    expect(await s.read(s.first.id)).toMatchObject({ nightId: s.from.id, status: "confirmed" });
    expect((await db.night.findUniqueOrThrow({ where: { id: s.from.id } })).status).toBe("open");
    expect(await db.rescheduleLink.count()).toBe(0);
    expect(await db.auditLog.count({ where: { kind: "night_cancelled" } })).toBe(0);
  });

  it("recusa uma noite de outro passeio, e a de quem já tem reserva lá", async () => {
    const s = await scene({ targetSeats: 20 });
    expect(await s.cancel(s.other.id)).toMatchObject({ reason: "target_not_found" });
    expect(await s.cancel(s.from.id)).toMatchObject({ reason: "target_not_found" });
    await s.book(s.bia.id, s.to.id, 1);
    expect(await s.cancel(s.to.id)).toMatchObject({ reason: "target_repeated" });
    expect(await s.read(s.first.id)).toMatchObject({ nightId: s.from.id });
  });

  it("não cancela depois que alguém já chegou", async () => {
    const s = await scene();
    await db.booking.update({ where: { id: s.first.id }, data: { attendance: "came" } });
    expect(await s.cancel()).toMatchObject({ reason: "checked_in" });
  });

  it("um grupo e uma reserva nova disputam as mesmas vagas: só um consegue", async () => {
    const s = await scene();
    const { createBooking } = await import("../../src/lib/bookings.ts");
    const extra = await db.user.create({ data: { name: "Caio Teste", email: "c@exemplo.com" } });
    const [moved, booked] = await Promise.all([
      s.cancel(s.to.id),
      createBooking({
        workspaceId: MAIN_WORKSPACE,
        customerId: extra.id,
        nightId: s.to.id,
        people: 1,
        idempotencyKey: randomUUID(),
      }),
    ]);
    expect([moved.status === "done", booked.status === "created"].filter(Boolean)).toHaveLength(1);
  });

  it("dois grupos trocando de noite ao mesmo tempo não travam", async () => {
    const s = await scene({ targetSeats: 20 });
    await s.book(
      (await db.user.create({ data: { name: "D", email: "d@exemplo.com" } })).id,
      s.to.id,
      1,
    );
    const request = { workspaceId: MAIN_WORKSPACE, actor: s.actor, reason: "sky" as const };
    const results = await Promise.all([
      cancelNight({ ...request, id: s.from.id, moveTo: s.to.id }),
      cancelNight({ ...request, id: s.to.id, moveTo: s.from.id }),
    ]);
    // Quem chega depois encontra a noite nova cancelada
    expect(results.map(({ status }) => status).sort()).toEqual(["done", "refused"]);
  });

  it("se a noite nova também cair, o link antigo dá lugar a outro", async () => {
    const s = await scene();
    await s.cancel(s.to.id);
    const old = await linkCodeFor(await deliver(), s.ana.email);
    await cancelNight({ workspaceId: MAIN_WORKSPACE, actor: s.actor, id: s.to.id, reason: "rain" });
    expect(await s.read(s.first.id)).toMatchObject({ status: "choose_date" });
    const reply = await send("post", "/v1/reschedule").send({ code: old });
    expect(reply.status).toBe(410);
    expect(reply.body.error).toContain("mudou a data de novo");
    expect((await deliver()).every(({ subject }) => subject.startsWith("Escolha outra"))).toBe(
      true,
    );
  });
});

describe("responder pelo link", () => {
  async function moved(moveTo = true) {
    const s = await scene();
    await s.cancel(moveTo ? s.to.id : undefined);
    const code = await linkCodeFor(await deliver(), s.ana.email);
    return { ...s, code };
  }
  const reply = (code: string, body: object) =>
    send("post", "/v1/reschedule/answer").send({ code, ...body });

  it("abrir não responde, e não conta quem é a pessoa", async () => {
    const { code, ana, to } = await moved();
    for (let i = 0; i < 2; i++) {
      const res = await send("post", "/v1/reschedule").send({ code });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ people: 4, totalCents: 72000, night: { id: to.id } });
      expect(JSON.stringify(res.body)).not.toContain(ana.email);
      expect(JSON.stringify(res.body)).not.toContain("Ana");
    }
  });

  it("aceitar confirma, e o mesmo link depois é recusado", async () => {
    const { code, first, to, read } = await moved();
    const res = await reply(code, { answer: "accept" });
    expect(res.body.status).toBe("confirmed");
    expect(await read(first.id)).toMatchObject({ status: "confirmed", nightId: to.id });
    const again = await reply(code, { answer: "cancel" });
    expect(again.status).toBe(410);
    expect(again.body.error).toContain("já foi usado");
    expect((await read(first.id)).status).toBe("confirmed");
    expect((await deliver()).map(({ subject }) => subject)[0]).toContain("Nova data confirmada");
  });

  it("o mesmo link, dez vezes ao mesmo tempo: só uma funciona", async () => {
    const { code } = await moved();
    const answers = await Promise.all(
      Array.from({ length: 10 }, (_, i) =>
        reply(code, { answer: i % 2 === 0 ? "accept" : "cancel" }),
      ),
    );
    const statuses = answers.map(({ status }) => status);
    expect(statuses.filter((status) => status === 200)).toHaveLength(1);
    expect(statuses.filter((status) => status === 410)).toHaveLength(9);
    const kinds = { in: ["date_confirmed" as const, "booking_cancelled" as const] };
    expect(await db.message.count({ where: { kind: kinds } })).toBe(1);
  });

  it("escolher outra noite solta a vaga guardada. Aceitar sem noite nova não existe", async () => {
    const { code, first, to, read, book, bia } = await moved(false);
    expect((await reply(code, { answer: "accept" })).status).toBe(409);
    expect((await reply(code, { answer: "choose", nightId: to.id })).status).toBe(200);
    expect(await read(first.id)).toMatchObject({ status: "confirmed", nightId: to.id });
    expect(await book(bia.id, to.id, 2)).toBeTruthy();
  });

  it("recusa a noite em que o cliente já tem reserva, a lotada e a de outro passeio", async () => {
    const { code, ana, other, to, first, read, book } = await moved(false);
    const mine = await book(ana.id, to.id, 1);
    const repeated = await reply(code, { answer: "choose", nightId: to.id });
    expect(repeated.status).toBe(409);
    expect(repeated.body.error).toContain("já tem uma reserva");
    await db.booking.delete({ where: { id: mine.id } });
    await db.night.update({ where: { id: to.id }, data: { seats: 3 } });
    expect((await reply(code, { answer: "choose", nightId: to.id })).body.error).toContain(
      "3 vagas",
    );
    expect((await reply(code, { answer: "choose", nightId: other.id })).status).toBe(404);
    // Uma recusa não gasta o link
    expect((await read(first.id)).status).toBe("choose_date");
    expect((await reply(code, { answer: "cancel" })).body.status).toBe("cancelled");
  });

  it("código inventado: 404. Torto: 400. E o banco só guarda o hash", async () => {
    const { code } = await moved();
    expect((await reply("A".repeat(32), { answer: "accept" })).status).toBe(404);
    expect((await reply("abc", { answer: "accept" })).status).toBe(400);
    const saved = JSON.stringify([
      await db.rescheduleLink.findMany(),
      await db.message.findMany(),
      await db.auditLog.findMany(),
    ]);
    expect(saved).not.toContain(code);
  });

  it("se o envio falha e se repete, o código é o mesmo", async () => {
    const s = await scene();
    await s.cancel(s.to.id);
    const codes: string[] = [];
    vi.spyOn(console, "error").mockImplementation(() => {});
    const failing = async (email: Email) => {
      if (isForGuide(email.subject)) return;
      if (codes.push(codeIn(email)) <= 2) throw new Error("fora do ar");
    };
    await deliverMessages(db, failing);
    await deliverMessages(db, failing, new Date(Date.now() + 2 * 60_000));
    expect(new Set(codes).size).toBe(2); // um por cliente, nas duas tentativas
    expect(codes).toHaveLength(4);
  });
});

describe("o prazo", () => {
  it("em 7 dias sem resposta, a vaga volta e o cliente é avisado", async () => {
    const s = await scene();
    await s.cancel(s.to.id);
    const code = await linkCodeFor(await deliver(), s.ana.email);
    expect((await nextExpiry(db))!.getTime()).toBeLessThanOrEqual(inDays(7).getTime());
    expect(await expireLinks(db, inDays(6))).toBe(0);
    const emails = await deliver(inDays(8));
    expect(emails.map(({ subject }) => subject.split(":")[0])).toEqual([
      "O prazo para a nova data acabou",
      "O prazo para a nova data acabou",
    ]);
    expect(await s.read(s.first.id)).toMatchObject({ status: "choose_date" });
    expect((await send("post", "/v1/reschedule").send({ code })).status).toBe(410);
    expect(await nextExpiry(db)).toBeNull();
  });

  it("mesmo sem o carteiro passar, um link vencido não responde", async () => {
    const s = await scene();
    await s.cancel(s.to.id);
    const result = await answerOffer(s.key, { answer: "accept" }, inDays(8));
    expect(result).toEqual({ status: "link", problem: "expired" });
  });

  it("se o passeio começa antes dos 7 dias, vale o começo dele", async () => {
    const s = await scene();
    await s.cancel(s.to.id);
    // Como se a agência tivesse movido o grupo dois dias antes da noite nova
    const expiresAt = new Date(s.to.startsAt.getTime() + 5 * DAY);
    await db.rescheduleLink.updateMany({ data: { expiresAt } });
    expect(await nextExpiry(db)).toEqual(s.to.startsAt);
    expect(await expireLinks(db, s.to.startsAt)).toBe(2);
  });
});

describe("pela API", () => {
  async function copy() {
    const owner = await enter("owner");
    const workspaceId = owner.find((c) => c.startsWith("trilha.demo="))!.split("=")[1]!;
    const nights = await db.night.findMany({
      where: { workspaceId, status: "open", startsAt: { gt: inDays(3) } },
      include: { bookings: true, guide: true },
      orderBy: { startsAt: "asc" },
    });
    return { owner, workspaceId, nights };
  }

  it("quem pode: a dona em todas, o guia só nas dele", async () => {
    const { owner, nights } = await copy();
    const guide = await enter("guide", owner);
    const customer = await enter("customer", owner);
    const own = nights.find((n) => n.guide.name === "Caio Reis")!;
    const other = nights.find((n) => n.guide.name !== "Caio Reis")!;
    const cancel = (id: string, cookie?: string[]) =>
      send("post", `/v1/agenda/nights/${id}/cancel`, cookie).send({ reason: "sky" });
    expect((await cancel(own.id)).status).toBe(401);
    expect((await cancel(own.id, customer)).status).toBe(403);
    expect((await cancel(other.id, guide)).status).toBe(403);
    expect((await send("get", `/v1/agenda/nights/${other.id}/targets`, guide)).status).toBe(403);
    expect((await send("get", `/v1/agenda/nights/${own.id}/targets`, guide)).status).toBe(200);
    expect((await cancel(own.id, guide)).status).toBe(200);
    expect((await cancel(own.id, guide)).status).toBe(409);
    expect((await cancel(own.id, await enter("owner"))).status).toBe(404); // outra cópia
    expect((await send("post", `/v1/agenda/bookings/${randomUUID()}/link`, guide)).status).toBe(
      403,
    );
  });

  it("a cliente responde pela conta, e as mensagens nunca mostram o link", async () => {
    const { owner, workspaceId, nights } = await copy();
    // Só a etiqueta da cópia: com o cookie do login, trocar de papel sairia da conta da dona
    const customer = await enter(
      "customer",
      owner.filter((c) => c.startsWith("trilha.demo=")),
    );
    const night = nights.find(({ bookings, seats }) => bookings.length > 0 && seats > 4)!;
    const booking = (
      await send("post", "/v1/bookings", customer).send({
        nightId: night.id,
        people: 1,
        idempotencyKey: randomUUID(),
      })
    ).body as { id: string; night: { id: string } };
    const targets = await send("get", `/v1/agenda/nights/${booking.night.id}/targets`, owner);
    const target = targets.body.data.find((n: { fits: boolean }) => n.fits);
    const cancelled = await send(
      "post",
      `/v1/agenda/nights/${booking.night.id}/cancel`,
      owner,
    ).send({
      reason: "rain",
      moveTo: target.id,
    });
    expect(cancelled.body).toMatchObject({ movedTo: target.id, emailed: false });
    const overview = await send("get", "/v1/agenda/overview", owner);
    expect(overview.body.waiting).toBe(cancelled.body.notified);

    const path = `/v1/bookings/${booking.id}/reschedule`;
    expect((await send("get", path, customer)).body).toMatchObject({
      night: { id: target.id },
      from: { reason: "rain" },
    });
    const messages = await send("get", "/v1/messages", customer);
    const message = messages.body.data.find((m: { kind: string }) => m.kind === "night_moved");
    expect(message.text).toContain(`/conta/viagem?reserva=${booking.id}`);
    expect(JSON.stringify(messages.body)).not.toContain("codigo");

    const other = await enter("customer");
    expect((await send("get", path, other)).status).toBe(404);
    expect((await send("post", path, customer).send({ answer: "accept" })).status).toBe(200);
    expect((await send("get", path, customer)).status).toBe(410);
    expect((await send("get", "/v1/activities", owner)).body.data[0].text).toContain("Moveu");
    // A cópia inteira ainda pode ser apagada
    await db.workspace.delete({ where: { id: workspaceId } });
    expect(await db.rescheduleLink.count({ where: { workspaceId } })).toBe(0);
  });

  it("a dona envia outro link só para quem perdeu o prazo", async () => {
    const { owner, nights } = await copy();
    const night = nights.find(({ bookings }) => bookings.length > 0)!;
    const id = night.bookings[0]!.id;
    const again = () => send("post", `/v1/agenda/bookings/${id}/link`, owner);
    expect((await again()).status).toBe(409);
    await send("post", `/v1/agenda/nights/${night.id}/cancel`, owner).send({ reason: "sky" });
    expect((await again()).status).toBe(409);
    await db.rescheduleLink.updateMany({ data: { expiresAt: inDays(-1) } });
    const late = await send("get", `/v1/agenda/bookings/${id}`, owner);
    expect(late.body.reschedule).toMatchObject({ expired: true });
    expect((await again()).body.reschedule).toMatchObject({ expired: false });
    // E ela ainda pode cancelar a pedido do cliente
    expect((await send("post", `/v1/agenda/bookings/${id}/cancel`, owner)).body.status).toBe(
      "cancelled",
    );
    expect(await db.rescheduleLink.count({ where: { bookingId: id, closedAt: null } })).toBe(0);
  });
});
