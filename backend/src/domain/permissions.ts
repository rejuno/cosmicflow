/*
 * QUEM PODE O QUÊ: a tabela de docs/produto.md, em um lugar só.
 * O que não está escrito aqui é negado.
 * A dona pode tudo, então a senha dela não basta: sem o código do celular ativo, ela não pode nada.
 * Na demonstração os dados são inventados, e a dona entra sem o código.
 */
export type Role = "customer" | "guide" | "owner";

// "ownNights": pode, mas só nas noites que a própria pessoa guia
type Rule = "always" | "ownNights";

const RULES = {
  "bookings:own": { customer: "always" },
  "messages:own": { customer: "always" },
  "agenda:read": { owner: "always" },
  "nights:open": { owner: "always" },
  "nights:edit": { owner: "always" }, // horário, guia e vagas. Cancelar é "nights:change"
  "travelers:read": { guide: "ownNights", owner: "always" },
  "nights:change": { guide: "ownNights", owner: "always" },
  "attendance:record": { guide: "ownNights", owner: "always" },
  "prices:change": { owner: "always" },
  "team:manage": { owner: "always" },
  "finance:read": { owner: "always" },
} satisfies Record<string, Partial<Record<Role, Rule>>>;

export type Action = keyof typeof RULES;

type Person = { id: string; role: Role; twoFactor: boolean; demoUntil: string | null };

export const needsTwoFactor = (person: Pick<Person, "role" | "demoUntil">) =>
  person.role === "owner" && person.demoUntil === null;

export function can(person: Person, action: Action, night?: { guideId: string }): boolean {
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
