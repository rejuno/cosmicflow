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
  "sky:watch": { customer: "always" },
  "profile:own": { customer: "always" }, // corrigir os próprios dados e apagar a conta
  "agenda:read": { owner: "always" },
  "nights:open": { owner: "always" },
  "nights:edit": { owner: "always" }, // horário, guia e vagas. Cancelar é "nights:change"
  "travelers:read": { guide: "ownNights", owner: "always" },
  "nights:change": { guide: "ownNights", owner: "always" },
  "guide:own": { guide: "always" }, // as próprias noites e folgas
  "nights:field": { guide: "ownNights", owner: "ownNights" }, // o material e o relatório: quem guiou
  "swaps:ask": { guide: "ownNights" },
  "swaps:answer": { owner: "always" },
  "bookings:manage": { owner: "always" }, // todas as reservas e clientes, e reservar por alguém
  "attendance:record": { guide: "ownNights", owner: "always" },
  "attendance:undo": { owner: "always" }, // desfazer um pagamento ou apagar a presença
  "prices:change": { owner: "always" },
  "team:manage": { owner: "always" },
  "audit:read": { owner: "always" },
  "alerts:manage": { owner: "always" }, // o limite, quem recebe, e verificar na hora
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

// Para barrar logo na entrada quem não pode em noite nenhuma. Quem passa ainda depende de can()
export const mayEver = (person: Person, action: Action) =>
  can(person, action, { guideId: person.id });

// O que a tela Equipe mostra. Sai das mesmas regras: a tabela não tem como mentir.
// As ações dos clientes ficam de fora
const LABELS: Partial<Record<Action, string>> = {
  "agenda:read": "Ver a agenda inteira",
  "travelers:read": "Ver quem vai em uma noite",
  "attendance:record": "Marcar presença e receber no local",
  "attendance:undo": "Desfazer um pagamento",
  "nights:field": "Conferir o material e fazer o relatório",
  "guide:own": "Marcar as próprias folgas",
  "swaps:ask": "Pedir troca de guia",
  "swaps:answer": "Responder a um pedido de troca",
  "bookings:manage": "Ver reservas e clientes, e reservar por alguém",
  "nights:change": "Cancelar ou remarcar uma noite",
  "nights:open": "Abrir noites",
  "nights:edit": "Mudar horário, vagas e guia",
  "prices:change": "Mudar preços",
  "team:manage": "Convidar guias e retirar acessos",
  "audit:read": "Ver quem mudou o quê",
  "alerts:manage": "Cuidar dos alertas de céu",
  "finance:read": "Ver o financeiro",
};

export const listPermissions = () =>
  Object.entries(LABELS).map(([key, action]) => {
    const rules: Partial<Record<Role, Rule>> = RULES[key as Action];
    return { action, guide: rules.guide ?? "never", owner: rules.owner ?? "never" } as const;
  });
