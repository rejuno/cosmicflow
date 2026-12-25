/* Cartões dos passeios. Preço e próxima data vêm do servidor. */
import type { ReactNode } from "react";
import { LINKS } from "../../content/links";
import { findPhoto, photoUrl } from "../../content/photos";
import { TOURS, type TourContent } from "../../content/tours";
import { useNextNightsQuery, useToursQuery } from "../../hooks/queries";
import { formatDatePart, formatHour, formatPrice } from "../../lib/format";
import type { Night } from "../../services/types";
import Photo from "./Photo";
import SiteLink from "./SiteLink";
import "./tour-cards.css";

const pending = <span aria-label="carregando">…</span>;

const nextDate = ({ date, startsAt }: Night) =>
  `${formatDatePart(date, { weekday: "short" })}, ${Number(date.slice(8))} ` +
  `${formatDatePart(date, { month: "short" })}, ${formatHour(startsAt)}`;

function CardPhoto({ file, hover }: { file: string; hover?: boolean }) {
  const { alt, width, height } = findPhoto(file);
  return (
    <Photo
      src={photoUrl(file)}
      alt={hover ? "" : alt}
      loading="lazy"
      width={width}
      height={height}
    />
  );
}

function TourCard({ tour }: { tour: TourContent }) {
  const tours = useToursQuery();
  const nights = useNextNightsQuery();
  const live = tours.data?.find(({ slug }) => slug === tour.slug);
  const next = nights.data?.find((night) => night.tour.slug === tour.slug);

  return (
    <li className="tour-card">
      <SiteLink to={LINKS.tour(tour.slug)}>
        <div className="tour-card__photo">
          <CardPhoto file={tour.cover} />
          <CardPhoto file={tour.hover} hover />
          <span className="tour-card__place">
            {tour.place.name.replace(" da Chapada dos Veadeiros", "")}
          </span>
        </div>
        <div className="tour-card__body">
          <h3>{live?.name ?? tour.name}</h3>
          <p>{tour.tagline}</p>
          <dl>
            <div>
              <dt>Ideal para</dt>
              <dd>{tour.idealFor}</dd>
            </div>
            <div>
              <dt>Duração</dt>
              <dd>
                {tour.duration}
                {next && `, até ${next.seats} pessoas`}
              </dd>
            </div>
            <div>
              <dt>Próxima saída</dt>
              <dd>
                {next
                  ? nextDate(next)
                  : nights.isPending
                    ? pending
                    : nights.isError
                      ? "Consulte"
                      : "Sem datas agora"}
              </dd>
            </div>
          </dl>
          <div className="tour-card__end">
            <p>
              <b className="price">
                {live ? formatPrice(live.priceCents) : tours.isPending ? pending : "Consulte"}
              </b>{" "}
              <span>por pessoa</span>
            </p>
            <span className="btn">Ver o passeio</span>
          </div>
        </div>
      </SiteLink>
    </li>
  );
}

const creditsOf = (tours: TourContent[]) =>
  [
    ...new Set(
      tours.flatMap(({ cover, hover }) => [cover, hover]).map((file) => findPhoto(file).credit),
    ),
  ].join("; ");

type Props = { title: ReactNode; tours?: TourContent[] };

export default function TourCards({ title, tours = TOURS }: Props) {
  return (
    <section className="tour-cards">
      <div className="wrap">
        <h2 className="section-title">{title}</h2>
        <ul
          className={`tour-cards__list ${tours.length === 2 ? "tour-cards__list--two" : ""}`}
          data-reveal-group
        >
          {tours.map((tour) => (
            <TourCard key={tour.slug} tour={tour} />
          ))}
        </ul>
        <p className="tour-cards__credit">Fotos: {creditsOf(tours)}</p>
      </div>
    </section>
  );
}
