import { randomUUID } from "node:crypto";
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
type Role = "customer" | "guide" | "owner";
type Method = "get" | "post" | "put";

const DESK = "/v1/agenda/bookings";
const FIELD = "/v1/guide/bookings";
const CUSTOMERS = "/v1/agenda/customers";
const RITA = { name: "Rita Conceição", email: "rita@exemplo.com", phone: "(62) 99999-0077" };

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

const send = (method: Method, path: string, cookie: string[] = []) => {
  const agent = request(app);
  const call =
    method === "get" ? agent.get(path) : method === "put" ? agent.put(path) : agent.post(path);
  return call.set("X-Forwarded-For", `198.51.100.${ip}`).set("Origin", SITE).set("Cookie", cookie);
};
const cookiesOf = (res: request.Response) =>
  ((res.headers["set-cookie"] ?? []) as unknown as string[]).map((c) => c.split(";")[0] ?? "");
const enter = async (role: Role, cookie: string[] = []) =>
  cookiesOf(await send("post", "/v1/auth/demo", cookie).send({ role }));

async function visitor(role: Role = "owner") {
  const cookie = await enter(role);
  const copy = cookie.find((c) => c.startsWith("trilha.demo="))?.split("=")[1] ?? "";
  const mine = forWorkspace(db, copy);
  // Uma reserva de uma noite que passou, sem pagamento nem presença
  const pending = () =>
    mine.booking.findFirstOrThrow({
      where: { attendance: null, night: { startsAt: { lt: new Date() } } },
      include: { night: true },
    });
  const nextNight = () =>
    mine.night.findFirstOrThrow({
      where: { startsAt: { gt: new Date() }, bookings: { none: {} } },
      orderBy: { startsAt: "asc" },
    });
  return { cookie, copy, mine, pending, nextNight };
}
const activity = async (cookie: string[]) =>
  (await send("get", "/v1/activities", cookie)).body.data[0].text.replace(/\u00a0/g, " ");

describe("quem pode", () => {
  const id = randomUUID();
  const OWNER_ONLY: [Method, string][] = [
    ["get", DESK],
    ["get", `${DESK}/sheet`],
    ["get", `${DESK}/${id}`],
    ["post", DESK],
    ["post", `${DESK}/${id}/cancel`],
    ["post", `${DESK}/${id}/payment/undo`],
    ["get", CUSTOMERS],
    ["get", `${CUSTOMERS}/sheet`],
    ["get", `${CUSTOMERS}/${id}`],
  ];

  it("sem login, 401. Guia e cliente, 403", async () => {
    const [guide, customer] = [await visitor("guide"), await visitor("customer")];
    for (const [method, path] of OWNER_ONLY) {
      expect([path, (await send(method, path)).status]).toEqual([path, 401]);
      expect([path, (await send(method, path, guide.cookie)).status]).toEqual([path, 403]);
      expect([path, (await send(method, path, customer.cookie)).status]).toEqual([path, 403]);
    }
    // A resposta do balcão traz o e-mail do cliente: o guia usa as rotas dele
    for (const [method, path] of [
      ["post", `${DESK}/${id}/payment`],
      ["put", `${DESK}/${id}/attendance`],
    ] as const) {
      expect((await send(method, path, guide.cookie)).status).toBe(403);
    }
    for (const [method, path] of [
      ["post", `${FIELD}/${id}/payment`],
      ["put", `${FIELD}/${id}/attendance`],
    ] as const) {
      expect((await send(method, path)).status).toBe(401);
      expect((await send(method, path, customer.cookie)).status).toBe(403);
    }
  });

  it("o guia recebe só nas noites dele, e não desfaz", async () => {
    const { cookie, mine } = await visitor("guide");
    const caio = await mine.user.findFirstOrThrow({ where: { name: "Caio Reis" } });
    const unmarked = { attendance: null, night: { startsAt: { lt: new Date() } } };
    // Nada marcado ainda: assim os dois guias têm uma noite para conferir, em qualquer dia
    await db.$executeRaw`TRUNCATE "payments"`;
    await mine.booking.updateMany({ data: { attendance: null, paid: false } });
    const find = (guideId: object) =>
      mine.booking.findFirstOrThrow({
        where: { ...unmarked, night: { ...unmarked.night, ...guideId } },
      });
    const own = await find({ guideId: caio.id });
    const other = await find({ NOT: { guideId: caio.id } });
    const pay = (id: string) =>
      send("post", `${FIELD}/${id}/payment`, cookie).send({ method: "pix" });

    expect((await pay(other.id)).status).toBe(403);
    expect(await mine.payment.count({ where: { bookingId: other.id } })).toBe(0);
    const paid = await pay(own.id);
    expect(paid.body.bookings.find((b: { id: string }) => b.id === own.id)).toMatchObject({
      attendance: "came",
      payment: { method: "pix", receivedBy: "Caio Reis" },
    });
    expect(JSON.stringify(paid.body)).not.toContain("@");
    expect((await send("post", `${DESK}/${own.id}/payment/undo`, cookie)).status).toBe(403);
    // Apagar a presença também é desfazer
    const erase = send("put", `${FIELD}/${own.id}/attendance`, cookie).send({ attendance: null });
    expect((await erase).status).toBe(400);
  });

  it("uma cópia não vê nem muda a reserva e o cliente de outra", async () => {
    const [a, b] = [await visitor(), await visitor()];
    const theirs = await b.pending();
    expect((await send("get", `${DESK}/${theirs.id}`, a.cookie)).status).toBe(404);
    expect((await send("get", `${CUSTOMERS}/${theirs.customerId}`, a.cookie)).status).toBe(404);
    const pay = send("post", `${DESK}/${theirs.id}/payment`, a.cookie).send({ method: "pix" });
    expect((await pay).status).toBe(404);
    const night = await a.nextNight();
    const book = await send("post", DESK, a.cookie).send({
      nightId: night.id,
      people: 1,
      idempotencyKey: randomUUID(),
      customerId: theirs.customerId,
    });
    expect(book.status).toBe(400);
    expect(book.body.details.customerId).toBeTruthy();
  });
});

describe("a lista de reservas", () => {
  it("busca, filtra e divide em páginas no servidor", async () => {
    const { cookie, mine } = await visitor();
    const list = async (query: string) => (await send("get", `${DESK}?${query}`, cookie)).body;
    const total = await mine.booking.count();

    const first = await list("period=all&pageSize=5");
    const second = await list("period=all&pageSize=5&page=2");
    expect(first).toMatchObject({ page: 1, pageSize: 5, total });
    const ids = [...first.data, ...second.data].map(({ id }: { id: string }) => id);
    expect(new Set(ids).size).toBe(10);

    // Sem acento, em maiúscula, ou pelo telefone sem traço
    const ana = await mine.user.findFirstOrThrow({ where: { name: "Ana Souza" } });
    const hers = await mine.booking.count({ where: { customerId: ana.id } });
    for (const search of ["ANA SOUZA", ana.phone!.replace(/\D/g, ""), ana.phone!]) {
      const found = await list(`period=all&search=${encodeURIComponent(search)}`);
      expect([search, found.total]).toEqual([search, hers]);
    }
    expect((await list("period=all&search=%25")).total).toBe(0); // % não é um curinga
    expect((await list("period=all&search=_")).total).toBe(0);

    const past = await list("period=past&situation=to_check&pageSize=50");
    expect(past.total).toBeGreaterThan(0);
    for (const { payment, attendance, night } of past.data) {
      expect([payment, attendance]).toEqual([null, null]);
      expect(Date.parse(night.startsAt)).toBeLessThan(Date.now());
    }
    const overview = await send("get", "/v1/agenda/overview", cookie);
    expect(overview.body.toCheck).toBe(past.total);
    for (const wrong of ["page=0", "pageSize=51", "period=ontem", "situation=x"]) {
      expect((await send("get", `${DESK}?${wrong}`, cookie)).status).toBe(400);
    }
  });
});

describe("reservar por alguém", () => {
  const book = (cookie: string[], body: object) =>
    send("post", DESK, cookie).send({ people: 2, idempotencyKey: randomUUID(), ...body });

  it("um cliente novo ganha a ficha, a mensagem e o registro. Repetir não duplica", async () => {
    const { cookie, mine, nextNight } = await visitor();
    const { id: nightId } = await nextNight();
    const body = { nightId, ...RITA, idempotencyKey: randomUUID() };
    const first = await book(cookie, body);
    expect(first.status).toBe(201);
    expect(first.body.customer.name).toBe(RITA.name);
    expect(first.body.customer.email).toMatch(/\.example$/); // na demonstração, inventado
    expect(await activity(cookie)).toMatch(
      new RegExp(`^Fez a reserva ${first.body.code}, .+ para 2 pessoas$`),
    );
    expect(await mine.message.count({ where: { bookingId: first.body.id } })).toBe(1);

    const again = await book(cookie, body);
    expect([again.status, again.body.id]).toEqual([200, first.body.id]);
    expect(await mine.user.count({ where: { name: RITA.name } })).toBe(1);

    const taken = await book(cookie, { nightId, ...RITA });
    expect(taken.status).toBe(409);
    expect(taken.body.details.email).toMatch(/já tem cadastro/);
  });

  it("faltam vagas: recusa como no site, e a ficha nova não fica", async () => {
    const { cookie, mine, nextNight } = await visitor();
    const night = await nextNight();
    await mine.night.update({ where: { id: night.id }, data: { seats: 2 } });
    const res = await book(cookie, { nightId: night.id, people: 3, ...RITA });
    expect(res.status).toBe(409);
    expect(await mine.user.count({ where: { name: RITA.name } })).toBe(0);
  });

  it("dois pedidos pela última vaga, um da equipe e um do site: só um entra", async () => {
    const { cookie, mine, nextNight } = await visitor();
    const customer = await enter("customer", cookie);
    const night = await nextNight();
    await mine.night.update({ where: { id: night.id }, data: { seats: 1 } });
    const site = { nightId: night.id, people: 1, idempotencyKey: randomUUID() };
    // Entrar como cliente encerrou a sessão da dona neste navegador
    const boss = await enter("owner", [cookie.find((c) => c.startsWith("trilha.demo="))!]);
    const results = await Promise.all([
      send("post", "/v1/bookings", customer).send(site),
      book(boss, { nightId: night.id, people: 1, ...RITA }),
    ]);
    expect(results.map(({ status }) => status).sort()).toEqual([201, 409]);
    expect(await mine.booking.count({ where: { nightId: night.id } })).toBe(1);
  });

  it("sem dizer quem é, mostra o erro de cada campo. Quem já vai não entra duas vezes", async () => {
    const { cookie, mine, nextNight } = await visitor();
    const { id: nightId } = await nextNight();
    const empty = await book(cookie, { nightId });
    expect(empty.status).toBe(400);
    expect(Object.keys(empty.body.details).sort()).toEqual(["email", "name", "phone"]);

    const ana = await mine.user.findFirstOrThrow({ where: { name: "Ana Souza" } });
    expect((await book(cookie, { nightId, customerId: ana.id })).status).toBe(201);
    const twice = await book(cookie, { nightId, customerId: ana.id });
    expect([twice.status, twice.body.error]).toEqual([
      409,
      "Este cliente já tem uma reserva nesta noite",
    ]);
    // Alguém da equipe não é cliente
    const caio = await mine.user.findFirstOrThrow({ where: { name: "Caio Reis" } });
    expect((await book(cookie, { nightId, customerId: caio.id })).status).toBe(400);
  });
});

describe("receber, desfazer e marcar presença", () => {
  const act = (cookie: string[], id: string) => ({
    pay: (method = "card") => send("post", `${DESK}/${id}/payment`, cookie).send({ method }),
    undo: () => send("post", `${DESK}/${id}/payment/undo`, cookie),
    mark: (attendance: string | null) =>
      send("put", `${DESK}/${id}/attendance`, cookie).send({ attendance }),
    cancel: () => send("post", `${DESK}/${id}/cancel`, cookie),
  });

  it("desfazer não apaga: o pagamento fica, com autor e hora, e dá para receber de novo", async () => {
    const { cookie, mine, pending } = await visitor();
    const booking = await pending();
    const { pay, undo, mark } = act(cookie, booking.id);
    const amountCents = booking.people * booking.unitPriceCents;

    expect((await pay("cheque")).status).toBe(400);
    expect((await pay()).body.payment).toMatchObject({ amountCents, receivedBy: "Marina Lopes" });
    expect((await mark("missed")).status).toBe(409);

    const undone = await undo();
    expect(undone.body).toMatchObject({
      payment: null,
      undonePayments: [{ amountCents, method: "card", undoneBy: "Marina Lopes" }],
    });
    expect(await activity(cookie)).toMatch(/^Desfez o pagamento de R\$ .+, em cartão$/);
    expect((await undo()).status).toBe(409);
    expect((await pay("cash")).body.undonePayments).toHaveLength(1);
    expect(await mine.payment.count({ where: { bookingId: booking.id } })).toBe(2);
  });

  it("dois toques juntos em Receber guardam um pagamento só", async () => {
    const { cookie, mine, pending } = await visitor();
    const { id } = await pending();
    const { pay } = act(cookie, id);
    const results = await Promise.all([pay(), pay()]);
    expect(results.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(await mine.payment.count({ where: { bookingId: id } })).toBe(1);
  });

  it("receber e marcar falta ao mesmo tempo: nunca ficam os dois", async () => {
    const { cookie, mine, pending } = await visitor();
    const { id } = await pending();
    const { pay, mark } = act(cookie, id);
    const results = await Promise.all([pay(), mark("missed")]);
    expect(results.map(({ status }) => status).sort()).toEqual([200, 409]);
    const { attendance } = await mine.booking.findFirstOrThrow({ where: { id } });
    const paid = await mine.payment.count({ where: { bookingId: id } });
    expect([attendance, paid]).toEqual(paid ? ["came", 1] : ["missed", 0]);
  });

  it("antes do dia não dá para receber. Cancelar pela equipe libera a vaga e avisa", async () => {
    const { cookie, mine } = await visitor();
    const tomorrow = new Date(Date.now() + 40 * 60 * 60 * 1000);
    const booking = await mine.booking.findFirstOrThrow({
      where: { night: { startsAt: { gt: tomorrow } } },
    });
    const { pay, mark, cancel } = act(cookie, booking.id);
    expect((await pay()).status).toBe(409);
    expect((await mark("came")).status).toBe(409);
    expect((await cancel()).body).toMatchObject({
      status: "cancelled",
      cancelReason: "agency",
      cancellable: false,
    });
    expect((await cancel()).status).toBe(200); // de novo: nada muda
    const messages = { where: { bookingId: booking.id, kind: "booking_cancelled" as const } };
    expect(await mine.message.count(messages)).toBe(1);
  });

  it("um passeio que já passou não se cancela", async () => {
    const { cookie, pending } = await visitor();
    const { id } = await pending();
    expect((await act(cookie, id).cancel()).status).toBe(409);
  });

  it("o banco recusa apagar ou corrigir um pagamento, e aceita desfazer uma vez", async () => {
    const { mine } = await visitor();
    const { id, receivedBy } = await mine.payment.findFirstOrThrow();
    const change = (data: object) => db.payment.update({ where: { id }, data });
    await expect(db.payment.delete({ where: { id } })).rejects.toThrow(/só pode ser desfeito/);
    await expect(change({ amountCents: 1 })).rejects.toThrow(/só pode ser desfeito/);
    await change({ undoneAt: new Date(), undoneBy: receivedBy });
    await expect(change({ undoneAt: null, undoneBy: null })).rejects.toThrow(
      /só pode ser desfeito/,
    );
  });
});

describe("clientes e planilhas", () => {
  it("a lista traz só clientes, e a ficha soma o que foi pago", async () => {
    const { cookie, mine } = await visitor();
    const { body } = await send("get", CUSTOMERS, cookie);
    expect(body.total).toBe(await mine.user.count({ where: { role: "customer" } }));
    const names = body.data.map((c: { name: string }) => c.name);
    expect(names).not.toContain("Marina Lopes");

    const paid = body.data.find((c: { paidCents: number }) => c.paidCents > 0);
    const { body: file } = await send("get", `${CUSTOMERS}/${paid.id}`, cookie);
    const sum = (file.bookings as { payment: { amountCents: number } | null }[]).reduce(
      (total, { payment }) => total + (payment?.amountCents ?? 0),
      0,
    );
    expect([file.paidCents, sum]).toEqual([paid.paidCents, paid.paidCents]);
  });

  it("um nome com fórmula sai como texto, e o download entra no registro", async () => {
    const { cookie, mine, pending } = await visitor();
    const { customerId } = await pending();
    const name = '=HYPERLINK("http://exemplo.com";"clique")';
    await mine.user.update({ where: { id: customerId }, data: { name } });

    for (const path of [`${DESK}/sheet?period=all`, `${CUSTOMERS}/sheet`]) {
      const res = await send("get", path, cookie);
      expect(res.status).toBe(200);
      expect(res.headers["content-type"]).toMatch(/text\/csv/);
      expect(res.headers["content-disposition"]).toMatch(/attachment; filename=trilha-celeste-/);
      expect(res.headers["cache-control"]).toBe("private, no-store");
      expect(res.text).toContain(`"'=HYPERLINK(""http://exemplo.com"";""clique"")"`);
      expect(res.text).not.toContain('"=HYPERLINK');
    }
    expect(await activity(cookie)).toMatch(/^Baixou a planilha de clientes, com \d+ linhas$/);
  });
});
