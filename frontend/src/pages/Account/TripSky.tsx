// O CÉU DA NOITE: de onde vem a nota
import LoadError from "../../components/agency/LoadError";
import type { TourContent } from "../../content/tours";
import { useSkyScoreQuery } from "../../hooks/queries";
import { formatHour } from "../../lib/format";
import { moonName, moonPhase } from "../../lib/moon";

export default function TripSky({ place, date }: { place: TourContent["place"]; date: string }) {
  const { data: sky, error, isPending, isFetching, refetch } = useSkyScoreQuery(place, date);

  return (
    <section className="panel" aria-labelledby="sky-title">
      <h2 id="sky-title">De onde vem a nota</h2>
      {isPending || (!sky && isFetching) ? (
        <p role="status">Buscando a previsão…</p>
      ) : !sky || sky.score === null ? (
        <>
          <LoadError
            message="Não conseguimos buscar os detalhes da previsão agora."
            error={error}
            onRetry={() => refetch()}
          />
        </>
      ) : (
        <>
          <dl className="rows">
            <div>
              <dt>Nuvens durante a noite</dt>
              <dd>{sky.cloudCover}%</dd>
            </div>
            <div>
              <dt>{moonName(moonPhase(date))}</dt>
              <dd>{sky.moonIllumination}% iluminada</dd>
            </div>
            <div>
              <dt>Escurece de verdade às</dt>
              <dd>{formatHour(sky.darkStart)}</dd>
            </div>
          </dl>
          <p>
            Quanto menos nuvens e menos Lua, maior a nota. A previsão é do MET Norway e ainda pode
            mudar até o dia.
          </p>
        </>
      )}
    </section>
  );
}
