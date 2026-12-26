import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearDb, db, TEST_DATABASE_URL } from "./testDb.ts";

process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.BETTER_AUTH_SECRET = "segredo-so-dos-testes-com-mais-de-32-letras";
process.env.ALLOWED_ORIGINS = "https://site.exemplo";
const { default: app } = await import("../../src/app.ts");
const { getDb } = await import("../../src/lib/db.ts");
const { cancelBooking, createBooking } = await import("../../src/lib/bookings.ts");
const { forWorkspace, MAIN_WORKSPACE } = await import("../../src/lib/workspaces.ts");
const { deliverMessages, startCourier } = await import("../../src/services/courier.ts");

const MINUTE = 60_000;
const STARTS_AT = new Date("2027-06-10T23:30:00Z");
let customerId: string;
let nightId: string;
let log: ReturnType<typeof vi.spyOn>;

async function fill(workspaceId: string) {
  const data = forWorkspace(db, workspaceId);
  const tag = workspaceId.slice(0, 4) + randomUUID().slice(0, 4);
  const guide = { name: "Caio", email: `caio-${tag}@exemplo.com`, role: "guide" as const };
  const guideId = (await data.user.create({ data: guide })).id;
  const ana = await data.user.create({
    data: { name: "Ana Teste", email: `ana-${tag}@exemplo.com` },
  });
  const place = await db.place.upsert({
    where: { slug: "vila" },
    update: {},
    create: { slug: "vila", name: "Vila", city: "Vila, GO", latitude: -14.1, longitude: -47.5 },
  });
  const tour = await data.tour.create({
    data: {
      slug: "a",
      name: "Observação",
      summary: "Teste",
      priceCents: 20000,
      defaultSeats: 10,
      durationMinutes: 120,
      placeId: place.id,
    },
  });
  const night = await data.night.create({
    data: {
      tourId: tour.id,
      guideId,
      nightDate: new Date("2027-06-10"),
      startsAt: STARTS_AT,
      seats: 10,
    },
  });
  return { customerId: ana.id, nightId: night.id, email: ana.email };
}

beforeEach(async () => {
  log = vi.spyOn(console, "error").mockImplementation(() => {});
  log.mockClear();
  await clearDb();
  ({ customerId, nightId } = await fill(MAIN_WORKSPACE));
});
afterAll(async () => {
  await db.$disconnect();
  await getDb().$disconnect();
});

const order = (key = randomUUID()) => ({
  workspaceId: MAIN_WORKSPACE,
  customerId,
  nightId,
  people: 2,
  idempotencyKey: key,
});
async function reserve() {
  const result = await createBooking(order());
  if (result.status === "refused") throw new Error(result.reason);
  return result.id;
}
const cancel = (id: string) =>
  cancelBooking({ workspaceId: MAIN_WORKSPACE, customerId, id }, nightId, null, new Date());
const later = (minutes: number) => new Date(Date.now() + minutes * MINUTE);
const works = () => vi.fn(async () => {});
const isDown = () =>
  vi.fn(async () => {
    throw new Error("serviço fora do ar");
  });

describe("a mensagem é gravada junto com a reserva", () => {
  it("uma por reserva e uma por cancelamento, mesmo com cliques repetidos", async () => {
    const same = order();
    const results = await Promise.all([1, 2, 3].map(() => createBooking(same)));
    const [first] = results;
    if (!first || first.status === "refused") throw new Error("não reservou");
    expect(await db.message.count()).toBe(1);

    await Promise.all([cancel(first.id), cancel(first.id)]);
    const kinds = (await db.message.findMany({ orderBy: { createdAt: "asc" } })).map((m) => m.kind);
    expect(kinds).toEqual(["booking_confirmed", "booking_cancelled"]);
  });

  it("se a mensagem não puder ser gravada, a reserva também não fica", async () => {
    await db.$executeRaw`ALTER TABLE messages ADD CONSTRAINT quebrada CHECK (false)`;
    try {
      await expect(createBooking(order())).rejects.toThrow(/quebrada/);
    } finally {
      await db.$executeRaw`ALTER TABLE messages DROP CONSTRAINT quebrada`;
    }
    expect(await db.booking.count()).toBe(0);
  });

  it("reserva recusada não gera mensagem", async () => {
    await createBooking({ ...order(), people: 11 });
    expect(await db.message.count()).toBe(0);
  });
});

describe("o carteiro", () => {
  it("com o e-mail fora do ar, a reserva funciona e a mensagem sai depois", async () => {
    const id = await reserve();
    const down = isDown();
    const next = await deliverMessages(db, down);

    expect(down).toHaveBeenCalledOnce();
    expect((await db.booking.findFirstOrThrow()).status).toBe("confirmed");
    expect(await db.message.findFirst()).toMatchObject({ status: "pending", attempts: 1 });
    expect(next!.getTime() - Date.now()).toBeLessThanOrEqual(MINUTE);

    // Antes da hora, não insiste
    const up = works();
    await deliverMessages(db, up, later(0.5));
    expect(up).not.toHaveBeenCalled();

    expect(await deliverMessages(db, up, later(2))).toBeNull();
    expect(up).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        to: expect.stringMatching(/^ana-/),
        subject: "Reserva confirmada: Observação",
        text: expect.stringContaining(id),
      }),
    );
    expect(await db.message.findFirst()).toMatchObject({ status: "sent", attempts: 2 });
    await deliverMessages(db, up, later(60 * 24));
    expect(up).toHaveBeenCalledOnce();
  });

  it("desiste na sexta falha, e o log não mostra o endereço da pessoa", async () => {
    await reserve();
    const down = isDown();
    for (let day = 0; day < 8; day++) await deliverMessages(db, down, later(day * 60 * 24));
    expect(down).toHaveBeenCalledTimes(6);
    expect(await db.message.findFirst()).toMatchObject({ status: "failed", attempts: 6 });
    expect(log).toHaveBeenCalledTimes(6);
    expect(log.mock.calls.join()).not.toMatch(/exemplo\.com|Ana/);
  });

  it("uma que falha não segura as outras", async () => {
    const id = await reserve();
    await db.message.updateMany({ data: { status: "sent", finishedAt: new Date() } });
    await cancel(id);
    await reserve();
    const send = vi.fn(async ({ subject }: { subject: string }) => {
      if (subject.startsWith("Reserva cancelada")) throw new Error("não");
    });
    await deliverMessages(db, send);
    const all = await db.message.groupBy({ by: ["status"], _count: true });
    expect(Object.fromEntries(all.map((s) => [s.status, s._count]))).toEqual({
      pending: 1,
      sent: 2,
    });
  });

  it("cancelou antes de a confirmação sair: só o cancelamento é enviado", async () => {
    await cancel(await reserve());
    const send = works();
    await deliverMessages(db, send);
    expect(send).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ subject: "Reserva cancelada: Observação" }),
    );
    expect(await db.message.findFirst({ where: { kind: "booking_confirmed" } })).toMatchObject({
      status: "skipped",
    });
  });

  it("dois servidores ao mesmo tempo não enviam a mesma mensagem duas vezes", async () => {
    await reserve();
    const send = works();
    await Promise.all([1, 2, 3, 4].map(() => deliverMessages(db, send)));
    expect(send).toHaveBeenCalledOnce();
  });

  it("se o servidor cair no meio do envio, a mensagem volta para a fila com o mesmo id", async () => {
    await reserve();
    const { id } = await db.message.findFirstOrThrow();
    const { claimMessages } = await import("../../src/lib/messages.ts");
    expect(await claimMessages(db, new Date())).toEqual([id]); // pegou, e caiu

    const send = works();
    await deliverMessages(db, send, later(4));
    expect(send).not.toHaveBeenCalled();
    await deliverMessages(db, send, later(6));
    expect(send).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ id }));
  });

  it("a demonstração nunca envia de verdade, e apagar a cópia leva as mensagens", async () => {
    const copy = randomUUID();
    await db.workspace.create({ data: { id: copy, expiresAt: later(60) } });
    const demo = await fill(copy);
    await createBooking({ ...order(), ...demo, workspaceId: copy });
    expect(await forWorkspace(db, MAIN_WORKSPACE).message.count()).toBe(0);

    const send = works();
    await deliverMessages(db, send);
    expect(send).not.toHaveBeenCalled();
    expect(await db.message.findFirst()).toMatchObject({ status: "simulated", workspaceId: copy });

    await db.workspace.delete({ where: { id: copy } });
    expect(await db.message.count()).toBe(0);
  });

  it("sem serviço de e-mail ligado, a mensagem fica como simulada", async () => {
    await reserve();
    await deliverMessages(db, null);
    expect(await db.message.findFirst()).toMatchObject({ status: "simulated" });
  });
});

it("o banco recusa uma enviada sem data, e uma mensagem que mistura duas cópias", async () => {
  await reserve();
  await expect(db.message.updateMany({ data: { status: "sent" } })).rejects.toThrow(
    /finished_has_date/,
  );
  const copy = randomUUID();
  await db.workspace.create({ data: { id: copy, expiresAt: later(60) } });
  const demo = await fill(copy);
  await expect(db.message.updateMany({ data: { userId: demo.customerId } })).rejects.toThrow(
    /foreign key/i,
  );
});

// Por último: depois de ligado, o carteiro continua acordado neste arquivo
it("pelo site: a resposta sai sem esperar o e-mail, e o carteiro acorda sozinho", async () => {
  let release = () => {};
  const stuck = new Promise<void>((done) => (release = done));
  const send = vi.fn(() => stuck);
  startCourier(send);

  const call = (path: string) =>
    request(app)
      .post(path)
      .set("X-Forwarded-For", "192.0.2.240")
      .set("Origin", "https://site.exemplo");
  const signUp = await call("/v1/auth/sign-up").send({
    name: "Bruno Teste",
    birthDate: "1990-05-10",
    phone: "(61) 99999-0000",
    email: "bruno@exemplo.com",
    password: "estrela123",
    acceptedTerms: true,
  });
  const cookies = (signUp.headers["set-cookie"] ?? []) as unknown as string[];
  const res = await call("/v1/bookings")
    .set(
      "Cookie",
      cookies.map((c) => c.split(";")[0] ?? ""),
    )
    .send({ nightId, people: 1, idempotencyKey: randomUUID() });

  expect(res.status).toBe(201);
  await vi.waitFor(() => expect(send).toHaveBeenCalledOnce());
  expect(await db.message.findFirst()).toMatchObject({ status: "pending" });
  release();
  await vi.waitFor(async () =>
    expect(await db.message.findFirst()).toMatchObject({ status: "sent" }),
  );
});
