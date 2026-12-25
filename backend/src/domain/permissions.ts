/*
 * QUEM PODE O QUÊ: a tabela de docs/produto.md, em um lugar só.
 * O que não está escrito aqui é negado.
 * A dona pode tudo, então a senha dela não basta: sem o código do celular ativo, ela não pode nada.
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

export const needsTwoFactor = (person: { role: Role }) => person.role === "owner";

export function can(
  person: { id: string; role: Role; twoFactor: boolean },
  action: Action,
  night?: { guideId: string },
): boolean {
  if (needsTwoFactor(person) && !person.twoFactor) return false;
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
