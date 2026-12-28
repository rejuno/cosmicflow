/* Cartões dos passeios. Preço e próxima data vêm do servidor. */
import type { ReactNode } from "react";
import { findPhoto, photoUrl } from "../../content/photos";
import { COMMON } from "../../content/texts/common";
import { toursIn, type TourContent } from "../../content/tours";
import { useNextNightsQuery, useToursQuery } from "../../hooks/queries";
import { useFormat, useLinks, useSiteLanguage } from "../../hooks/useSite";
import type { SiteLanguage } from "../../lib/language";
import Photo from "./Photo";
import SiteLink from "./SiteLink";
import "./tour-cards.css";

function CardPhoto({ file, hover }: { file: string; hover?: boolean }) {
  const { alt, width, height } = findPhoto(file, useSiteLanguage());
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
  const t = COMMON[useSiteLanguage()];
  const links = useLinks();
  const format = useFormat();
  const pending = <span aria-label={t.loading}>…</span>;
  const tours = useToursQuery();
  const nights = useNextNightsQuery();
  const live = tours.data?.find(({ slug }) => slug === tour.slug);
  const next = nights.data?.find((night) => night.tour.slug === tour.slug);

  return (
    <li className="tour-card">
      <SiteLink to={links.tour(tour.slug)}>
        <div className="tour-card__photo">
          <CardPhoto file={tour.cover} />
          <CardPhoto file={tour.hover} hover />
          <span className="tour-card__place">{tour.area}</span>
        </div>
        <div className="tour-card__body">
          <h3>{live?.name ?? tour.name}</h3>
          <p>{tour.tagline}</p>
          <dl>
            <div>
              <dt>{t.card.idealFor}</dt>
              <dd>{tour.idealFor}</dd>
            </div>
            <div>
              <dt>{t.card.duration}</dt>
              <dd>
                {tour.duration}
                {next && t.card.upTo(next.seats)}
              </dd>
            </div>
            <div>
              <dt>{t.card.next}</dt>
              <dd>
                {next
                  ? `${format.shortDate(next.date)}, ${format.hour(next.startsAt)}`
                  : nights.isPending
                    ? pending
                    : nights.isError
                      ? t.ask
                      : t.card.noDates}
              </dd>
            </div>
          </dl>
          <div className="tour-card__end">
            <p>
              <b className="price">
                {live ? format.price(live.priceCents) : tours.isPending ? pending : t.ask}
              </b>{" "}
              <span>{t.perPerson}</span>
            </p>
            <span className="btn">{t.card.see}</span>
          </div>
        </div>
      </SiteLink>
    </li>
  );
}

const creditsOf = (tours: TourContent[], language: SiteLanguage) =>
  [
    ...new Set(
      tours
        .flatMap(({ cover, hover }) => [cover, hover])
        .map((file) => findPhoto(file, language).credit),
    ),
  ].join("; ");

type Props = { title: ReactNode; tours?: TourContent[] };

export default function TourCards({ title, tours: chosen }: Props) {
  const language = useSiteLanguage();
  const tours = chosen ?? toursIn(language);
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
        <p className="tour-cards__credit">
          {COMMON[language].card.photos} {creditsOf(tours, language)}
        </p>
      </div>
    </section>
  );
}
