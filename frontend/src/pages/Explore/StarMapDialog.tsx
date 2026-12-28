// O MAPA DAS ESTRELAS de um lugar, agora. A localização da pessoa só é pedida se ela clicar
import { useState } from "react";
import LoadError from "../../components/agency/LoadError";
import { coordinatesOf, type PlaceContent } from "../../content/places";
import { EXPLORE } from "../../content/texts/explore";
import { useSkyChartQuery } from "../../hooks/queries";
import { useTexts } from "../../hooks/useSite";
import SkyDialog from "./SkyDialog";

// Duas casas (cerca de 1 km) bastam: o céu é o mesmo, e o endereço exato não sai do navegador
const round = (value: number) => Math.round(value * 100) / 100;

export default function StarMapDialog({
  place,
  onClose,
}: {
  place: PlaceContent;
  onClose: () => void;
}) {
  const t = useTexts(EXPLORE).starMap;
  const [mine, setMine] = useState<{ lat: number; lon: number }>();
  const [denied, setDenied] = useState(false);
  const { latitude, longitude } = coordinatesOf(place);
  const name = mine ? t.here : place.name;
  const { data, error, isFetching, refetch } = useSkyChartQuery(
    mine ?? { lat: round(latitude), lon: round(longitude) },
  );

  function locate() {
    setDenied(false);
    if (!navigator.geolocation) return setDenied(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setMine({ lat: round(coords.latitude), lon: round(coords.longitude) }),
      () => setDenied(true),
    );
  }

  return (
    <SkyDialog title={t.title(name)} onClose={onClose}>
      {data?.imageUrl ? (
        <img className="sky-dialog__map" src={data.imageUrl} alt={t.alt(name)} />
      ) : isFetching ? (
        <p role="status">{t.loading}</p>
      ) : (
        <LoadError message={t.failed} error={error} onRetry={() => refetch()} />
      )}
      {!mine && (
        <button type="button" className="explore-link" onClick={locate}>
          {t.mine}
        </button>
      )}
      {denied && <p role="alert">{t.denied}</p>}
      <p className="explore-note">
        {t.note} {t.credit}
      </p>
    </SkyDialog>
  );
}
