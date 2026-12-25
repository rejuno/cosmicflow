// ENTRAR NA DEMONSTRAÇÃO com um clique, ou trocar de papel sem sair da mesma cópia
import { useEnterDemo } from "../../hooks/session";
import type { Person } from "../../services/types";

const ROLES: { role: Person["role"]; label: string }[] = [
  { role: "customer", label: "Cliente" },
  { role: "guide", label: "Guia" },
  { role: "owner", label: "Dona" },
];

export default function DemoButtons({ current }: { current?: Person["role"] }) {
  const { mutate, isPending, variables, error } = useEnterDemo();

  return (
    <>
      <div className="demo__roles" role="group" aria-label="Entrar na demonstração como">
        {ROLES.map(({ role, label }) => (
          <button
            key={role}
            type="button"
            className="btn"
            aria-pressed={current && role === current}
            disabled={isPending || role === current}
            onClick={() => mutate(role)}
          >
            {isPending && variables === role ? "Abrindo…" : label}
          </button>
        ))}
      </div>
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
    </>
  );
}
