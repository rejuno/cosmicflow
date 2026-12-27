// O MATERIAL (regra 14): conferido um a um, antes de sair. A lista muda com o passeio
import { useMarkPrep } from "../../hooks/guide";
import type { NightDetail, Person } from "../../services/types";

export default function Prep({ me, night }: { me: Person; night: NightDetail }) {
  const { mutate, variables, isPending, error } = useMarkPrep(me, night.id);
  const items = night.work.prep.map((item) =>
    // A marca aparece no toque. Se o servidor recusar, ela volta
    isPending && variables.item === item.item ? { ...item, done: variables.done } : item,
  );
  const done = items.filter((item) => item.done).length;

  return (
    <section className="card">
      <div className="card__head">
        <h2>Material</h2>
        <b aria-live="polite">
          {done} de {items.length} {done === 1 ? "pronto" : "prontos"}
        </b>
      </div>
      {!night.editable && <p className="empty">O passeio já começou: a lista fica como estava.</p>}
      <ul className="prep">
        {items.map(({ item, label, done }) => (
          <li key={item}>
            <label>
              <input
                type="checkbox"
                checked={done}
                disabled={!night.editable}
                onChange={() => {
                  if (!isPending) mutate({ item, done: !done });
                }}
              />
              <span>{label}</span>
            </label>
          </li>
        ))}
      </ul>
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
    </section>
  );
}
