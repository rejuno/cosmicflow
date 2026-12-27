// OS PASSEIOS DA AGÊNCIA: o que cada um custa, quantas vagas abre e o que o site diz dele
import { useState } from "react";
import { Navigate } from "react-router";
import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { photoUrl } from "../../content/photos";
import { TOURS } from "../../content/tours";
import { runsAgency, useOfficeToursQuery } from "../../hooks/agenda";
import { useAccount } from "../../hooks/useAccount";
import { formatDuration, formatPrice, plural } from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import type { OfficeTour, Person } from "../../services/types";
import EditTour from "./EditTour";
import OfficePage from "./OfficePage";
import OfficeState from "./OfficeState";

export const meta = () =>
  agencyMeta({
    title: "Passeios da agência · Trilha Celeste",
    description: "Preço, vagas e resumo de cada passeio.",
    image: "ceu-parque",
  });

function TourCard({ tour, onEdit }: { tour: OfficeTour; onEdit: () => void }) {
  const photo = TOURS.find(({ slug }) => slug === tour.slug)?.photo.file ?? "via-lactea";
  return (
    <li className="card office-tour">
      <Photo src={photoUrl(photo)} alt="" />
      <div>
        <h2>{tour.name}</h2>
        <p>{tour.summary}</p>
        <dl className="rows">
          <div>
            <dt>Preço por pessoa</dt>
            <dd>{formatPrice(tour.priceCents)}</dd>
          </div>
          <div>
            <dt>Vagas por noite</dt>
            <dd>{tour.defaultSeats}</dd>
          </div>
          <div>
            <dt>Duração</dt>
            <dd>{formatDuration(tour.durationMinutes)}</dd>
          </div>
          <div>
            <dt>Na agenda</dt>
            <dd>{plural(tour.nextNights, "noite", "noites")}</dd>
          </div>
        </dl>
        <div className="form__buttons">
          <button
            type="button"
            className="btn btn--primary"
            aria-label={`Editar ${tour.name}`}
            onClick={onEdit}
          >
            Editar
          </button>
          <SiteLink to={LINKS.tour(tour.slug)} className="btn">
            Ver no site<span className="sr-only">: {tour.name}</span>
          </SiteLink>
        </div>
      </div>
    </li>
  );
}

function ToursOf({ me }: { me: Person }) {
  const { data: tours, error, isError, isFetching, refetch } = useOfficeToursQuery(me);
  const [editing, setEditing] = useState("");
  const [saved, setSaved] = useState("");
  const chosen = tours?.find(({ slug }) => slug === editing);

  return (
    <OfficePage title="Passeios" subtitle="O preço novo vale só para reservas novas.">
      {chosen && (
        <EditTour
          me={me}
          tour={chosen}
          onClose={() => setEditing("")}
          onSaved={() => {
            setEditing("");
            setSaved(`${chosen.name}: mudança salva. Ela já vale no site.`);
          }}
        />
      )}
      <p className="saved" role="status">
        {saved}
      </p>
      {tours ? (
        <ul className="office-tours">
          {tours.map((tour) => (
            <TourCard
              key={tour.slug}
              tour={tour}
              onEdit={() => {
                setSaved("");
                setEditing(tour.slug);
              }}
            />
          ))}
        </ul>
      ) : (
        <OfficeState failed={isError && !isFetching} error={error} onRetry={refetch} />
      )}
    </OfficePage>
  );
}

export default function Tours() {
  const { me } = useAccount();
  if (!runsAgency(me)) return <Navigate to={LINKS.account} replace />;
  return <ToursOf me={me} />;
}
