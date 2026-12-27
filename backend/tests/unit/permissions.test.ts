import { describe, expect, it } from "vitest";
import { ageOn } from "../../src/domain/agencyDay.ts";
import { can } from "../../src/domain/permissions.ts";
import { visitorIp } from "../../src/middlewares/accountLimits.ts";

const customer = { id: "ana", role: "customer", twoFactor: false, demoUntil: null };
const guide = { id: "caio", role: "guide", twoFactor: false, demoUntil: null };
const owner = { id: "marina", role: "owner", twoFactor: true, demoUntil: null };
const own = { guideId: "caio" };
const other = { guideId: "bia" };

// [ação, cliente, guia na noite dele, guia na noite de outro, dona]: a tabela de docs/produto.md
describe("quem pode o quê", () => {
  it.each([
    ["bookings:own", true, false, false, false],
    ["messages:own", true, false, false, false],
    ["sky:watch", true, false, false, false],
    ["agenda:read", false, false, false, true],
    ["nights:open", false, false, false, true],
    ["nights:edit", false, false, false, true],
    ["travelers:read", false, true, false, true],
    ["nights:change", false, true, false, true],
    ["attendance:record", false, true, false, true],
    ["attendance:undo", false, false, false, true],
    ["bookings:manage", false, false, false, true],
    ["prices:change", false, false, false, true],
    ["team:manage", false, false, false, true],
    ["audit:read", false, false, false, true],
    ["alerts:manage", false, false, false, true],
    ["finance:read", false, false, false, true],
  ])("%s", (action, asCustomer, asGuide, asOtherGuide, asOwner) => {
    expect([
      can(customer, action, own),
      can(guide, action, own),
      can(guide, action, other),
      can(owner, action, own),
    ]).toEqual([asCustomer, asGuide, asOtherGuide, asOwner]);
  });

  it("sem o código do celular ativo, a dona não pode nada", () => {
    expect(can({ ...owner, twoFactor: false }, "team:manage")).toBe(false);
  });

  it("na demonstração, a dona não precisa do código", () => {
    const demo = { ...owner, twoFactor: false, demoUntil: "2026-12-26T12:00:00.000Z" };
    expect(can(demo, "team:manage")).toBe(true);
  });

  it("sem dizer qual é a noite, o guia não pode", () => {
    expect(can(guide, "nights:change")).toBe(false);
  });
});

it.each([
  ["2008-12-25", 18],
  ["2008-12-26", 17],
])("quem nasceu em %s tem %i anos em 25/12/2026", (birthDate, age) => {
  expect(ageOn(birthDate, "2026-12-25")).toBe(age);
});

it("reconhece o visitante que chega pela Vercel, e ignora um endereço inválido", () => {
  const ip = "10.0.0.1";
  expect(visitorIp({ headers: { "x-forwarded-for": "203.0.113.7, 10.0.0.1" }, ip })).toBe(
    "203.0.113.7",
  );
  expect(visitorIp({ headers: { "x-forwarded-for": "qualquer coisa" }, ip })).toBe(ip);
  expect(visitorIp({ headers: {}, ip })).toBe(ip);
});
