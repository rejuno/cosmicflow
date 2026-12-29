/* Os passeios ao lado do telescópio (scenes/telescope.ts). No celular, só os passeios. */
import Emphasis from "../../components/agency/Emphasis";
import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import { photoSizes, photoUrl } from "../../content/photos";
import { COMMON } from "../../content/texts/common";
import { HOME } from "../../content/texts/home";
import { toursIn, type TourContent } from "../../content/tours";
import { useSkyScoreQuery, useToursQuery } from "../../hooks/queries";
import { useFormat, useLinks, useSiteLanguage } from "../../hooks/useSite";

function TourItem({ tour }: { tour: TourContent }) {
  const language = useSiteLanguage();
  const t = HOME[language].tours;
  const common = COMMON[language];
  const links = useLinks();
  const format = useFormat();
  const tours = useToursQuery();
  const sky = useSkyScoreQuery(tour.place);
  const live = tours.data?.find(({ slug }) => slug === tour.slug);
  const pending = <span aria-label={common.loading}>…</span>;

  return (
    <article className="showcase__item">
      <div className="showcase__photo">
        <Photo
          srcSet={photoSizes(tour.photo.file)}
          sizes="(max-width: 899px) 92vw, 50vw"
          src={photoUrl(tour.photo.file)}
          alt={tour.photo.alt}
          loading="lazy"
          width="960"
          height="640"
        />
      </div>
      <p className="showcase__credit">
        {common.photoBy} {tour.photo.credit}
      </p>
      <div className="showcase__text">
        <p className="showcase__place">{tour.place.name}</p>
        <h3>{live?.name ?? tour.name}</h3>
        <p>{live?.summary ?? tour.summary}</p>
        <dl className="showcase__facts">
          <div>
            <dt>{t.duration}</dt>
            <dd>{tour.duration}</dd>
          </div>
          <div>
            <dt>{t.price}</dt>
            <dd>{live ? format.price(live.priceCents) : tours.isPending ? pending : common.ask}</dd>
          </div>
          <div>
            <dt>{common.scoreToday}</dt>
            <dd>
              {typeof sky.data?.score === "number"
                ? format.score(sky.data.score)
                : sky.isPending
                  ? pending
                  : t.noForecast}
            </dd>
          </div>
        </dl>
        <div className="actions">
          <SiteLink to={links.tour(tour.slug)} className="btn btn--primary">
            {common.pickDate}
          </SiteLink>
          <SiteLink to={links.forecast} className="btn">
            {common.forecast}
          </SiteLink>
        </div>
      </div>
    </article>
  );
}

export default function Showcase() {
  const language = useSiteLanguage();
  const t = HOME[language].tours;
  return (
    <section className="showcase" aria-label={t.label}>
      <div className="showcase__stage" aria-hidden="true" />
      <div className="showcase__list">
        <h2 className="showcase__title section-title">
          <Emphasis text={t.title} />
        </h2>
        {toursIn(language).map((tour) => (
          <TourItem key={tour.slug} tour={tour} />
        ))}
      </div>
    </section>
  );
}
