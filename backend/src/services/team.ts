/*
 * SERVIÇO DA EQUIPE. A dona nunca vê nem escolhe a senha de ninguém: quem é convidado cria a sua
 * pelo link que chega por e-mail. Não conhece o Express.
 */
import { listPermissions } from "../domain/permissions.ts";
import { sampleEmail } from "../domain/sampleData.ts";
import { HttpError } from "../lib/errors.ts";
import { changeAccess, createGuide, findTeam, inviteAgain } from "../lib/team.ts";
import { MAIN_WORKSPACE } from "../lib/workspaces.ts";
import type { InviteBody, Team, TeamMember } from "../schemas/team.ts";
import { canSendEmail, wakeCourier } from "./courier.ts";

async function listMembers(workspaceId: string): Promise<TeamMember[]> {
  const people = await findTeam(workspaceId, new Date());
  return people.map(({ emailVerified, _count, ...person }) => ({
    ...person,
    invited: !emailVerified && _count.messages > 0,
    nextNights: _count.nights,
  }));
}

export const getTeam = async (workspaceId: string): Promise<Team> => ({
  data: await listMembers(workspaceId),
  permissions: listPermissions(),
});

async function memberOf(workspaceId: string, id: string): Promise<TeamMember> {
  const member = (await listMembers(workspaceId)).find((person) => person.id === id);
  if (!member) throw notFound();
  return member;
}
const notFound = () => new HttpError(404, "Guia não encontrado");

// Sem e-mail, o link não teria como chegar, e a pessoa ficaria na equipe sem conseguir entrar.
// Na demonstração nada é enviado: o convite conta como simulado
function needEmail(workspaceId: string): void {
  if (workspaceId !== MAIN_WORKSPACE || canSendEmail()) return;
  throw new HttpError(409, "Este site ainda não envia e-mails, e o convite não chegaria");
}

/*
 * Na demonstração, o endereço digitado vira um inventado. Um e-mail só pode ter uma conta no sistema
 * inteiro: guardar o de alguém de verdade impediria essa pessoa de se cadastrar, e recusar um que já
 * existe contaria a um estranho quem é cliente
 */
export const emailIn = (workspaceId: string, email: string) =>
  workspaceId === MAIN_WORKSPACE
    ? email
    : sampleEmail(`${email.split("@")[0]}@trilhaceleste.example`, workspaceId);

const EMAIL_TAKEN = "Esse e-mail já está cadastrado";

export async function inviteGuide(
  workspaceId: string,
  actorId: string,
  { name, email, phone }: InviteBody,
): Promise<TeamMember> {
  needEmail(workspaceId);
  const person = { name, phone, email: emailIn(workspaceId, email) };
  const id = await createGuide(workspaceId, actorId, person);
  if (!id) throw new HttpError(409, EMAIL_TAKEN, { email: EMAIL_TAKEN });
  wakeCourier();
  return memberOf(workspaceId, id);
}

export async function resendInvite(workspaceId: string, id: string): Promise<TeamMember> {
  needEmail(workspaceId);
  if (!(await inviteAgain(workspaceId, id))) {
    throw new HttpError(409, "Não há um convite esperando por esta pessoa");
  }
  wakeCourier();
  return memberOf(workspaceId, id);
}

export async function setAccess(
  workspaceId: string,
  actorId: string,
  id: string,
  active: boolean,
): Promise<TeamMember> {
  const result = await changeAccess(workspaceId, actorId, id, active);
  if (result.status === "not_found") throw notFound();
  if (result.status === "has_nights") {
    const { nights } = result;
    const still = nights === 1 ? "1 noite" : `${nights} noites`;
    throw new HttpError(409, `Ainda há ${still} na agenda desta pessoa. Troque o guia antes.`);
  }
  return memberOf(workspaceId, id);
}
