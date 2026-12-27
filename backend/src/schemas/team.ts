import { z } from "zod";
import { email, fullName, phone, role } from "./account.ts";
import { pageNumber } from "./catalog.ts";

/* A EQUIPE */

export const teamMember = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  role,
  active: z.boolean().describe("false: o acesso foi retirado"),
  invited: z.boolean().describe("Recebeu o convite, mas ainda não criou a senha"),
  nextNights: z.int().min(0).describe("Noites abertas que ainda vai guiar"),
});
export type TeamMember = z.infer<typeof teamMember>;

const rule = z.enum(["always", "ownNights", "never"]);
export const team = z.object({
  data: z.array(teamMember),
  permissions: z
    .array(z.object({ action: z.string(), guide: rule, owner: rule }))
    .describe("A mesma tabela que o servidor usa para decidir. ownNights: só nas próprias noites"),
});
export type Team = z.infer<typeof team>;

export const inviteBody = z.object({ name: fullName, email, phone });
export type InviteBody = z.infer<typeof inviteBody>;

export const accessBody = z.object({
  active: z.boolean({ error: "Diga se a pessoa pode entrar" }),
});

/* O REGISTRO */

export const activitiesQuery = z.object({
  page: pageNumber("A página").max(1000, "A página vai até 1000").default(1),
  pageSize: pageNumber("O tamanho da página").max(50, "A página tem no máximo 50").default(20),
});
export type ActivitiesQuery = z.infer<typeof activitiesQuery>;

export const activityList = z.object({
  data: z.array(
    z.object({
      id: z.uuid(),
      date: z.iso.datetime(),
      person: z.string().describe("Quem fez"),
      text: z.string().describe("O que mudou, com os valores de antes e de depois"),
    }),
  ),
  page: z.int(),
  pageSize: z.int(),
  total: z.int(),
});
export type ActivityList = z.infer<typeof activityList>;
