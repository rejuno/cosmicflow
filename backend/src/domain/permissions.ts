/*
 * QUEM PODE O QUÊ: a tabela de docs/produto.md, em um lugar só.
 * O que não está escrito aqui é negado.
 */
export type Role = "customer" | "guide" | "owner";

// "ownNights": pode, mas só nas noites que a própria pessoa guia
type Rule = "always" | "ownNights";

const RULES = {
  "bookings:own": { customer: "always" },
  "travelers:read": { guide: "ownNights", owner: "always" },
  "nights:change": { guide: "ownNights", owner: "always" },
  "attendance:record": { guide: "ownNights", owner: "always" },
  "prices:change": { owner: "always" },
  "team:manage": { owner: "always" },
  "finance:read": { owner: "always" },
} satisfies Record<string, Partial<Record<Role, Rule>>>;

export type Action = keyof typeof RULES;

export function can(
  person: { id: string; role: Role },
  action: Action,
  night?: { guideId: string },
): boolean {
  const rules: Partial<Record<Role, Rule>> = RULES[action];
  switch (rules[person.role]) {
    case "always":
      return true;
    case "ownNights":
      return night?.guideId === person.id;
    default:
      return false;
  }
}
