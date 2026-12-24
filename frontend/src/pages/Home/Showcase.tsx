/* Os passeios ao lado do telescópio (scenes/telescope.ts). */
import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { photoUrl } from "../../content/photos";
import { TOURS, type TourContent } from "../../content/tours";
import { useSkyScoreQuery, useToursQuery } from "../../hooks/queries";
import { formatPrice, formatScore } from "../../lib/format";

function TourItem({ tour }: { tour: TourContent }) {
  const tours = useToursQuery();
  const sky = useSkyScoreQuery(tour.place);
  const live = tours.data?.find(({ slug }) => slug === tour.slug);
  const pending = <span aria-label="carregando">…</span>;

  return (
    <article className="showcase__item">
      <div className="showcase__photo">
        <Photo
          src={photoUrl(tour.photo.file)}
          alt={tour.photo.alt}
          loading="lazy"
          width="960"
          height="640"
        />
      </div>
      <p className="showcase__credit">Foto: {tour.photo.credit}</p>
      <div className="showcase__text">
        <p className="showcase__place">{tour.place.name}</p>
        <h3>{live?.name ?? tour.name}</h3>
        <p>{live?.summary ?? tour.summary}</p>
        <dl className="showcase__facts">
          <div>
            <dt>Duração</dt>
            <dd>{tour.duration}</dd>
          </div>
          <div>
            <dt>Por pessoa</dt>
            <dd>{live ? formatPrice(live.priceCents) : tours.isPending ? pending : "Consulte"}</dd>
          </div>
          <div>
            <dt>Nota do céu hoje</dt>
            <dd>
              {typeof sky.data?.score === "number"
                ? formatScore(sky.data.score)
                : sky.isPending
                  ? pending
                  : "Sem previsão"}
            </dd>
          </div>
        </dl>
        <div className="actions">
          <SiteLink to={LINKS.tour(tour.slug)} className="btn btn--primary">
            Marcar uma data
          </SiteLink>
          <SiteLink to={LINKS.forecast} className="btn">
            Previsão do céu
          </SiteLink>
        </div>
      </div>
    </article>
  );
}

export default function Showcase() {
  return (
    <section className="showcase" aria-label="Passeios mais procurados">
      <div className="showcase__stage" aria-hidden="true" />
      <div className="showcase__list">
        <h2 className="showcase__title section-title">
          Os passeios mais <em>procurados</em>
        </h2>
        {TOURS.map((tour) => (
          <TourItem key={tour.slug} tour={tour} />
        ))}
      </div>
    </section>
  );
}
