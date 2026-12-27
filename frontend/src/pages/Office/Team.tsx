// A EQUIPE: quem trabalha na agência, convites, acessos e o que cada papel pode
import { useState } from "react";
import { Navigate } from "react-router";
import Face from "../../components/agency/Face";
import { LINKS } from "../../content/links";
import { runsAgency, useChangeAccess, useInviteAgain, useTeamQuery } from "../../hooks/agenda";
import { useAccount } from "../../hooks/useAccount";
import { plural } from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import type { Person, Team, TeamMember } from "../../services/types";
import InviteGuide from "./InviteGuide";
import OfficePage from "./OfficePage";
import OfficeState from "./OfficeState";
import RemoveAccess from "./RemoveAccess";

export const meta = () =>
  agencyMeta({
    title: "Equipe · Trilha Celeste",
    description: "Quem trabalha na agência e o que cada pessoa pode fazer.",
    image: "ceu-parque",
  });

const RULES = { always: "Sim", ownNights: "Só nas próprias noites", never: "Não" };

function situation({ role, active, invited }: TeamMember) {
  if (role === "owner") return "Dona";
  if (!active) return "Guia, sem acesso";
  return invited ? "Guia, convite enviado" : "Guia";
}

type MemberProps = {
  me: Person;
  member: TeamMember;
  onRemove: () => void;
  onDone: (message: string) => void;
};

function Member({ me, member, onRemove, onDone }: MemberProps) {
  const access = useChangeAccess(me);
  const invite = useInviteAgain(me);
  const { id, name, active } = member;
  const error = access.error ?? invite.error;

  return (
    <li className="card member">
      <div className="member__who">
        <Face name={name} />
        <div>
          <h2>{name}</h2>
          <p>{situation(member)}</p>
        </div>
      </div>
      <dl className="rows">
        <div>
          <dt>E-mail</dt>
          <dd className="member__email">{member.email}</dd>
        </div>
        <div>
          <dt>WhatsApp</dt>
          <dd>{member.phone ?? "Não informado"}</dd>
        </div>
        <div>
          <dt>Na agenda</dt>
          <dd>{plural(member.nextNights, "noite", "noites")}</dd>
        </div>
      </dl>
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
      {member.role === "guide" && (
        <div className="member__actions">
          {active && member.invited && (
            <button
              type="button"
              className="btn"
              aria-label={`Reenviar convite de ${name}`}
              disabled={invite.isPending}
              onClick={() =>
                invite.mutate(id, { onSuccess: () => onDone(`Convite de ${name} reenviado.`) })
              }
            >
              Reenviar convite
            </button>
          )}
          {active ? (
            <button
              type="button"
              className="btn"
              aria-label={`Retirar acesso de ${name}`}
              onClick={onRemove}
            >
              Retirar acesso
            </button>
          ) : (
            <button
              type="button"
              className="btn"
              aria-label={`Devolver acesso de ${name}`}
              disabled={access.isPending}
              onClick={() =>
                access.mutate(
                  { id, active: true },
                  { onSuccess: () => onDone(`${name} já pode entrar de novo.`) },
                )
              }
            >
              Devolver acesso
            </button>
          )}
        </div>
      )}
    </li>
  );
}

function Permissions({ permissions }: Pick<Team, "permissions">) {
  return (
    <section className="card">
      <h2 id="permissions-title">O que cada um pode fazer</h2>
      <p>Quem confere é o servidor, em cada pedido. A tela só mostra.</p>
      <table className="permissions" aria-labelledby="permissions-title">
        <thead>
          <tr>
            <th scope="col">Ação</th>
            <th scope="col">Guia</th>
            <th scope="col">Dona</th>
          </tr>
        </thead>
        <tbody>
          {permissions.map(({ action, guide, owner }) => (
            <tr key={action}>
              <th scope="row">{action}</th>
              <td data-rule={guide}>{RULES[guide]}</td>
              <td data-rule={owner}>{RULES[owner]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function TeamOf({ me }: { me: Person }) {
  const { data: team, error, isError, isFetching, refetch } = useTeamQuery(me);
  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState("");
  const [saved, setSaved] = useState("");
  const leaving = team?.data.find(({ id }) => id === removing);

  return (
    <OfficePage
      title="Equipe"
      subtitle="Quem trabalha na agência e o que cada pessoa pode fazer."
      action={
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => {
            setSaved("");
            setInviting(true);
          }}
        >
          Convidar guia
        </button>
      }
    >
      {inviting && (
        <InviteGuide
          me={me}
          onClose={() => setInviting(false)}
          onSaved={({ name, email }) => {
            setInviting(false);
            setSaved(
              me.demoUntil
                ? `${name} entrou na equipe, com um convite simulado.`
                : `${name} entrou na equipe. O convite vai para ${email}.`,
            );
          }}
        />
      )}
      {leaving && (
        <RemoveAccess
          me={me}
          guide={leaving}
          onClose={() => setRemoving("")}
          onSaved={() => {
            setRemoving("");
            setSaved(`O acesso de ${leaving.name} foi retirado.`);
          }}
        />
      )}
      <p className="saved" role="status">
        {saved}
      </p>
      {team ? (
        <>
          <ul className="members">
            {team.data.map((member) => (
              <Member
                key={member.id}
                me={me}
                member={member}
                onDone={setSaved}
                onRemove={() => {
                  setSaved("");
                  setRemoving(member.id);
                }}
              />
            ))}
          </ul>
          <Permissions permissions={team.permissions} />
        </>
      ) : (
        <OfficeState failed={isError && !isFetching} error={error} onRetry={refetch} />
      )}
    </OfficePage>
  );
}

export default function TeamPage() {
  const { me } = useAccount();
  if (!runsAgency(me)) return <Navigate to={LINKS.account} replace />;
  return <TeamOf me={me} />;
}
