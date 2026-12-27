// DE OLHO NO CÉU: as noites sem reserva que a pessoa pediu para acompanhar
import Score from "../../components/agency/Score";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { useWatch, useWatchesQuery } from "../../hooks/sky";
import { formatHour, formatShortDate } from "../../lib/format";
import type { Person } from "../../services/types";

export default function WatchedNights({ me, mine }: { me: Person; mine: Set<string> }) {
  const { data: watches } = useWatchesQuery(me);
  const { mutate, isPending } = useWatch(me);
  const nights = watches?.data.filter(({ id }) => !mine.has(id)) ?? [];
  if (nights.length === 0) return null;

  return (
    <section className="card watched" aria-labelledby="watched-title">
      <h2 id="watched-title">De olho no céu</h2>
      <p>
        O aviso chega {watches?.emailed ? "no seu e-mail e " : ""}em Mensagens assim que o céu
        melhorar.
      </p>
      <ul>
        {nights.map(({ id, date, startsAt, tour, sky }) => (
          <li key={id}>
            <span>
              <SiteLink to={LINKS.chooseNight(tour.slug, date)}>{tour.name}</SiteLink>
              <small>
                {formatShortDate(date)}, {formatHour(startsAt)}
              </small>
            </span>
            <Score sky={sky} />
            <button
              type="button"
              className="link"
              disabled={isPending}
              onClick={() => mutate({ id, on: false })}
            >
              Não avisar mais
              <span className="sr-only">
                : {tour.name}, {formatShortDate(date)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
