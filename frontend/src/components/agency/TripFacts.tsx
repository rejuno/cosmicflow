// OS DADOS DE UMA NOITE: iguais no resumo, antes de confirmar, e no comprovante
import { TOURS } from "../../content/tours";
import { formatHour, formatLongDate, formatPrice, plural } from "../../lib/format";

type Props = {
  slug: string;
  date: string;
  startsAt: string;
  guide: string;
  people: number;
  unitPriceCents: number;
};

export default function TripFacts({ slug, date, startsAt, guide, people, unitPriceCents }: Props) {
  const meeting = TOURS.find((tour) => tour.slug === slug)?.meeting;
  return (
    <>
      <dl className="trip-facts">
        <div>
          <dt>Quando</dt>
          <dd>
            {formatLongDate(date)}, {formatHour(startsAt)}
          </dd>
        </div>
        {meeting && (
          <div>
            <dt>Ponto de encontro</dt>
            <dd>{meeting.place}</dd>
          </div>
        )}
        <div>
          <dt>Guia</dt>
          <dd>{guide}</dd>
        </div>
        <div>
          <dt>Grupo</dt>
          <dd>
            {plural(people, "pessoa", "pessoas")}, {formatPrice(unitPriceCents)} cada
          </dd>
        </div>
      </dl>
      <p className="trip-total">
        <span>Total no dia</span>
        <b>{formatPrice(unitPriceCents * people)}</b>
      </p>
    </>
  );
}
