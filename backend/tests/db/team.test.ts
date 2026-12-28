import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { seed } from "../../prisma/seed.ts";
import { clearBookings, clearDb, db, TEST_DATABASE_URL } from "./testDb.ts";

const SITE = "https://site.exemplo";
process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.BETTER_AUTH_SECRET = "segredo-so-dos-testes-com-mais-de-32-letras";
process.env.ALLOWED_ORIGINS = SITE;
const { default: app } = await import("../../src/app.ts");
const { getDb } = await import("../../src/lib/db.ts");
const { startCourier } = await import("../../src/services/courier.ts");
const { changeAccess } = await import("../../src/lib/team.ts");
const { openNights } = await import("../../src/lib/agenda.ts");
const { clearOldDemos, forWorkspace, MAIN_WORKSPACE } = await import("../../src/lib/workspaces.ts");
const { addDays, agencyToday } = await import("../../src/domain/agencyDay.ts");
const { startOf } = await import("../../src/domain/newNights.ts");
type Email = import("../../src/services/courier.ts").Email;
type Role = "customer" | "guide" | "owner";

const DATE = addDays(agencyToday(new Date()), 40);
const PASSWORD = "estrela123";
const LIA = { name: "Lia Costa", email: "lia@exemplo.com", phone: "(62) 99999-0050" };

let ip = 0;
let inbox: Email[] = [];
beforeEach(async () => {
  ip++;
  await settle();
  await clearDb();
  await db.verification.deleteMany();
  await seed(db);
  inbox = [];
  startCourier(async (email) => void inbox.push(email));
});
afterAll(async () => {
  startCourier(null);
  await db.$disconnect();
  await getDb().$disconnect();
});

const settle = () =>
  vi.waitFor(async () => expect(await db.message.count({ where: { status: "pending" } })).toBe(0), {
    timeout: 5000,
  });

const send = (method: "get" | "post" | "put", path: string, cookie: string[] = []) => {
  const agent = request(app);
  const call =
    method === "get" ? agent.get(path) : method === "put" ? agent.put(path) : agent.post(path);
  return call.set("X-Forwarded-For", `203.0.113.${ip}`).set("Origin", SITE).set("Cookie", cookie);
};
const cookiesOf = (res: request.Response) =>
  ((res.headers["set-cookie"] ?? []) as unknown as string[]).map((c) => c.split(";")[0] ?? "");

async function visitor(role: Role = "owner") {
  const cookie = cookiesOf(await send("post", "/v1/auth/demo").send({ role }));
  const copy = cookie.find((c) => c.startsWith("trilha.demo="))?.split("=")[1] ?? "";
  const mine = forWorkspace(db, copy);
  const people = await mine.user.findMany({ select: { id: true, name: true } });
  return { cookie, copy, mine, idOf: (name: string) => people.find((p) => p.name === name)!.id };
}

// A dona da agência de verdade, com o código do celular ativo
async function owner() {
  const res = await send("post", "/v1/auth/sign-up").send({
    ...LIA,
    name: "Dona Teste",
    email: `dona${ip}@exemplo.com`,
    birthDate: "1980-05-10",
    password: PASSWORD,
    acceptedTerms: true,
  });
  const { id } = res.body.user;
  await db.user.update({ where: { id }, data: { role: "owner", twoFactorEnabled: true } });
  await settle();
  inbox = [];
  return { id: id as string, cookie: cookiesOf(res) };
}

const activities = async (cookie: string[]) =>
  (await send("get", "/v1/activities", cookie)).body.data as { person: string; text: string }[];
const plain = (text = "") => text.replace(/\u00a0/g, " ");

describe("só a dona mexe na equipe", () => {
  const ROUTES = [
    ["get", "/v1/team"],
    ["post", "/v1/team"],
    ["post", `/v1/team/${randomUUID()}/invite`],
    ["put", `/v1/team/${randomUUID()}/access`],
    ["get", "/v1/activities"],
  ] as const;

  it.each(ROUTES)("%s %s: 401 sem login, 403 para guia e cliente", async (method, path) => {
    expect((await send(method, path)).status).toBe(401);
    for (const role of ["guide", "customer"] as const) {
      const { cookie, mine } = await visitor(role);
      expect((await send(method, path, cookie).send(LIA)).status).toBe(403);
      expect(await mine.user.count({ where: { name: LIA.name } })).toBe(0);
    }
  });

  it("a tabela de permissões diz o mesmo que o servidor faz", async () => {
    const { cookie } = await visitor();
    const { permissions } = (await send("get", "/v1/team", cookie)).body;
    expect(permissions).toContainEqual({ action: "Abrir noites", guide: "never", owner: "always" });
    expect(permissions).toContainEqual(
      expect.objectContaining({ action: "Ver quem vai em uma noite", guide: "ownNights" }),
    );
  });
});

describe("convidar um guia", () => {
  const codeFrom = (email?: Email) => /codigo=([\w-]+)/.exec(email?.text ?? "")?.[1] ?? "";
  const createPassword = (code: string, password = PASSWORD) =>
    send("post", "/v1/auth/reset-password").send({ code, password });
  const signIn = () =>
    send("post", "/v1/auth/sign-in").send({ email: LIA.email, password: PASSWORD });

  it("do convite até a primeira entrada, com a senha que só a pessoa conhece", async () => {
    const { cookie } = await owner();
    const res = await send("post", "/v1/team", cookie).send(LIA);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ ...LIA, role: "guide", active: true, invited: true });
    expect((await signIn()).status).toBe(401); // ainda não há senha

    await settle();
    expect(inbox.map(({ to, subject }) => [to, subject])).toEqual([
      [LIA.email, "Convite para a equipe da Trilha Celeste"],
    ]);
    const code = codeFrom(inbox[0]);
    expect(res.text).not.toContain(code);
    expect(JSON.stringify(await db.message.findMany())).not.toContain(code);
    expect(JSON.stringify(await db.auditLog.findMany())).not.toContain(code);
    const link = await db.verification.findFirstOrThrow({ orderBy: { createdAt: "desc" } });
    const days = (link.expiresAt.getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(6.9);
    expect(days).toBeLessThanOrEqual(7);

    const both = await Promise.all([createPassword(code), createPassword(code, "cometa4567")]);
    expect(both.map((r) => r.status).sort()).toEqual([204, 400]);
    await settle();
    expect(inbox).toHaveLength(1); // não trocou senha nenhuma: não há o que avisar

    const [me] = (await send("get", "/v1/team", cookie)).body.data.filter(
      (p: { email: string }) => p.email === LIA.email,
    );
    expect(me.invited).toBe(false);
    expect((await send("post", `/v1/team/${me.id}/invite`, cookie)).status).toBe(409);
  });

  it("quem criou a senha entra como guia", async () => {
    const { cookie } = await owner();
    await send("post", "/v1/team", cookie).send(LIA);
    await settle();
    await createPassword(codeFrom(inbox[0]));
    const res = await signIn();
    expect(res.body.user).toMatchObject({ role: "guide", emailConfirmed: true });
  });

  it("reenviar manda outro link, e usar um derruba os dois", async () => {
    const { cookie } = await owner();
    const { id } = (await send("post", "/v1/team", cookie).send(LIA)).body;
    await settle();
    expect((await send("post", `/v1/team/${id}/invite`, cookie)).status).toBe(200);
    await settle();
    const [first, second] = inbox.map(codeFrom);
    expect(second).not.toBe(first);
    expect((await createPassword(second!)).status).toBe(204);
    expect((await createPassword(first!)).status).toBe(400);
  });

  it("recusa um e-mail que já tem conta, e um campo errado", async () => {
    const { cookie } = await owner();
    const email = `DONA${ip}@exemplo.com`;
    const taken = await send("post", "/v1/team", cookie).send({ ...LIA, email });
    expect(taken.status).toBe(409);
    expect(taken.body.details).toHaveProperty("email");
    const wrong = await send("post", "/v1/team", cookie).send({
      name: "Lia",
      email: "x",
      phone: "1",
    });
    expect(Object.keys(wrong.body.details).sort()).toEqual(["email", "name", "phone"]);
    // Ninguém vira dona por aqui
    const sneaky = await send("post", "/v1/team", cookie).send({ ...LIA, role: "owner" });
    expect(sneaky.body.role).toBe("guide");
  });

  it("sem serviço de e-mail, recusa: a pessoa não teria como entrar", async () => {
    const { cookie } = await owner();
    startCourier(null);
    expect((await send("post", "/v1/team", cookie).send(LIA)).status).toBe(409);
    expect(await db.user.count({ where: { email: LIA.email } })).toBe(0);
  });

  it("na demonstração, nada é enviado e o e-mail digitado não é guardado", async () => {
    const { cookie, mine } = await visitor();
    const res = await send("post", "/v1/team", cookie).send(LIA);
    expect(res.status).toBe(201);
    expect(res.body.email).toMatch(/^lia\.\w{8}@trilhaceleste\.example$/);
    await settle();
    expect(inbox).toEqual([]);
    expect(await mine.message.count({ where: { kind: "team_invite", status: "simulated" } })).toBe(
      1,
    );
    expect(await db.user.count({ where: { email: LIA.email } })).toBe(0);
    // Quem tem esse e-mail continua podendo se cadastrar
    expect((await send("post", "/v1/team", cookie).send(LIA)).status).toBe(409);
  });
});

describe("retirar e devolver o acesso", () => {
  const access = (cookie: string[], id: string, active: boolean) =>
    send("put", `/v1/team/${id}/access`, cookie).send({ active });

  it("com noites marcadas, pede para trocar o guia antes", async () => {
    const { cookie, mine, idOf } = await visitor();
    const id = idOf("Bia Santos");
    const res = await access(cookie, id, false);
    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/Ainda há \d noites/);
    expect((await mine.user.findFirst({ where: { id } }))?.active).toBe(true);
  });

  it("sem noites, sai na hora de todos os navegadores. As noites antigas continuam dela", async () => {
    const { cookie, copy, mine, idOf } = await visitor("guide");
    const id = idOf("Caio Reis");
    const boss = cookiesOf(await send("post", "/v1/auth/demo", cookie).send({ role: "owner" }));
    const guide = cookiesOf(
      await send("post", "/v1/auth/demo", [`trilha.demo=${copy}`]).send({ role: "guide" }),
    );
    const past = addDays(agencyToday(new Date()), -10);
    await clearBookings(copy);
    await mine.nightReport.deleteMany();
    await mine.night.deleteMany({ where: { guideId: id } });
    // A observação é só dele: nos outros passeios, a data pode já ter uma noite
    const tour = (await mine.tour.findFirst({ where: { slug: "observacao" } }))!;
    await mine.night.create({
      data: {
        tourId: tour.id,
        guideId: id,
        nightDate: new Date(past),
        startsAt: startOf(past, "20:30"),
        seats: 10,
      },
    });
    expect((await send("get", "/v1/me", guide)).status).toBe(200);

    expect((await access(boss, id, false)).body).toMatchObject({ active: false, nextNights: 0 });
    expect((await send("get", "/v1/me", guide)).status).toBe(401);
    const back = await send("post", "/v1/auth/demo", boss).send({ role: "guide" });
    expect(back.status).toBe(403);
    expect(await mine.night.count({ where: { guideId: id } })).toBe(1);
    const options = await send("get", "/v1/agenda/options", boss);
    expect(options.body.guides.map((g: { id: string }) => g.id)).not.toContain(id);

    expect((await access(boss, id, true)).body.active).toBe(true);
    expect((await send("get", "/v1/me", guide)).status).toBe(401); // a sessão antiga não volta
    expect((await activities(boss)).map(({ text }) => text)).toEqual([
      "Devolveu o acesso de Caio Reis",
      "Retirou o acesso de Caio Reis",
    ]);
  });

  it("não vale para a dona, nem para um cliente, nem para alguém de outra cópia", async () => {
    const [a, b] = [await visitor(), await visitor()];
    for (const id of [a.idOf("Marina Lopes"), a.idOf("Ana Souza"), b.idOf("Bia Santos"), "abc"]) {
      expect((await access(a.cookie, id, false)).status).toBe(404);
    }
    expect(await db.user.count({ where: { active: false } })).toBe(0);
  });

  it("nunca sobra uma noite com um guia sem acesso, mesmo com os dois pedidos juntos", async () => {
    const { copy, cookie, mine, idOf } = await visitor();
    const actorId = idOf("Marina Lopes");
    for (let i = 0; i < 8; i++) {
      const guide = (await send("post", "/v1/team", cookie).send({ ...LIA, email: `g${i}@x.com` }))
        .body;
      const date = addDays(DATE, i);
      await Promise.all([
        changeAccess(copy, actorId, guide.id, false),
        openNights({
          workspaceId: copy,
          actorId,
          tour: "observacao",
          guideId: guide.id,
          seats: 10,
          nights: [{ date, startsAt: startOf(date, "20:30") }],
        }),
      ]);
    }
    const orphans = await mine.night.count({
      where: { status: "open", startsAt: { gt: new Date() }, guide: { active: false } },
    });
    expect(orphans).toBe(0);
  });
});

describe("o registro", () => {
  const change = { priceCents: 25000, defaultSeats: 10, summary: "Uma noite inteira de estrelas." };

  it("diz quem mudou o quê, com o antes e o depois, do mais novo para o mais antigo", async () => {
    const { cookie, idOf } = await visitor();
    const night = { tour: "observacao", guideId: idOf("Bia Santos"), date: DATE, time: "20:30" };
    const opened = await send("post", "/v1/agenda/nights", cookie).send({
      ...night,
      seats: 10,
      weeks: 1,
    });
    expect(opened.status).toBe(201);
    await send("put", "/v1/agenda/tours/observacao", cookie).send(change);
    await send("put", "/v1/agenda/tours/observacao", cookie).send(change); // nada mudou
    await send("post", "/v1/team", cookie).send(LIA);

    const list = await activities(cookie);
    expect(list.map(({ person }) => person)).toEqual(Array(3).fill("Marina Lopes"));
    const [invited, tour, nights] = list.map(({ text }) => plain(text));
    expect(invited).toBe("Convidou Lia Costa para a equipe");
    expect(tour).toBe(
      "Mudou o passeio Observação guiada no cerrado: preço de R$ 180 para R$ 250 e o resumo",
    );
    expect(nights).toMatch(/^Abriu 1 noite de Observação guiada no cerrado, com Bia Santos/);

    const page = await send("get", "/v1/activities?page=2&pageSize=2", cookie);
    expect(page.body).toMatchObject({ page: 2, total: 3 });
    expect(page.body.data).toHaveLength(1);
  });

  it("um pedido recusado não deixa linha", async () => {
    const { cookie, mine, idOf } = await visitor();
    await send("put", `/v1/team/${idOf("Bia Santos")}/access`, cookie).send({ active: false });
    await send("put", "/v1/agenda/tours/marte", cookie).send(change);
    expect(await mine.auditLog.count()).toBe(0);
  });

  it("se o registro falhar, a mudança também não fica", async () => {
    const { copy, mine } = await visitor();
    const { changeTour } = await import("../../src/lib/agendaTours.ts");
    // Quem mudou não existe: a chave estrangeira recusa a linha do registro
    await expect(changeTour(copy, randomUUID(), "observacao", change)).rejects.toThrow();
    const tour = await mine.tour.findFirst({ where: { slug: "observacao" } });
    expect(tour?.priceCents).toBe(18000);
  });

  it("ninguém muda nem apaga uma linha, e a demonstração vencida se apaga inteira", async () => {
    const { cookie, copy } = await visitor();
    await send("put", "/v1/agenda/tours/observacao", cookie).send(change);
    await expect(db.auditLog.updateMany({ data: { kind: "guide_invited" } })).rejects.toThrow();
    await expect(db.auditLog.deleteMany()).rejects.toThrow();
    expect(await db.auditLog.count()).toBe(1);

    await db.workspace.update({ where: { id: copy }, data: { expiresAt: new Date(0) } });
    await clearOldDemos(db, new Date());
    expect(await db.auditLog.count()).toBe(0);
    expect(await db.workspace.count({ where: { id: MAIN_WORKSPACE } })).toBe(1);
  });

  it("cada cópia só vê o próprio registro", async () => {
    const [a, b] = [await visitor(), await visitor()];
    await send("put", "/v1/agenda/tours/observacao", a.cookie).send(change);
    expect(await activities(a.cookie)).toHaveLength(1);
    expect(await activities(b.cookie)).toEqual([]);
  });
});

it("um cliente cadastrado pela dona cria a senha em Esqueci minha senha, e vê a reserva", async () => {
  const { cookie } = await owner();
  const night = await db.night.findFirstOrThrow({ where: { startsAt: { gt: new Date() } } });
  const booked = await send("post", "/v1/agenda/bookings", cookie).send({
    ...LIA,
    nightId: night.id,
    people: 1,
    idempotencyKey: randomUUID(),
  });
  expect(booked.status).toBe(201);
  await settle();
  expect(inbox.map(({ to }) => to)).toEqual([LIA.email]);

  await send("post", "/v1/auth/forgot-password").send({ email: LIA.email });
  await settle();
  const code = /codigo=([\w-]+)/.exec(inbox.at(-1)?.text ?? "")?.[1] ?? "";
  await send("post", "/v1/auth/reset-password").send({ code, password: PASSWORD });
  const entry = await send("post", "/v1/auth/sign-in").send({
    email: LIA.email,
    password: PASSWORD,
  });
  expect(entry.body.user).toMatchObject({ role: "customer" });
  const mine = await send("get", "/v1/bookings", cookiesOf(entry));
  expect(mine.body.data.map((b: { id: string }) => b.id)).toEqual([booked.body.id]);
});
