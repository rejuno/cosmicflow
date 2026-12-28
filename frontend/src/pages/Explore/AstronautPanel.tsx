import LoadError from "../../components/agency/LoadError";
import { EXPLORE } from "../../content/texts/explore";
import { useAstronautQuery } from "../../hooks/queries";
import { useTexts } from "../../hooks/useSite";
import Panel from "./Panel";

export default function AstronautPanel() {
  const t = useTexts(EXPLORE).astronaut;
  const { data, error, isFetching, refetch } = useAstronautQuery();

  return (
    <Panel id="astronauta" kind="explore-tall" icon="astronaut" label={t.label}>
      <div className="explore-tall__image explore-portrait">
        {/* Sem a foto, fica a primeira letra do nome, que já está atrás */}
        <span aria-hidden="true">{data?.name[0]}</span>
        {data?.profile_image && (
          <img
            src={data.profile_image}
            alt={t.portrait(data.name)}
            loading="lazy"
            onError={(event) => (event.currentTarget.style.visibility = "hidden")}
          />
        )}
      </div>
      <div className="explore-tall__text">
        {data ? (
          <>
            <h2>{data.name}</h2>
            <p>{t.text}</p>
            <a
              className="explore-link"
              href={t.wikipedia + encodeURIComponent(data.name)}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t.story} <span aria-hidden="true">→</span>
            </a>
            <p className="explore-note">
              <a href={data.image_credit_url} target="_blank" rel="noopener noreferrer">
                {t.credit}
              </a>
            </p>
          </>
        ) : error && !isFetching ? (
          <LoadError message={t.failed} error={error} onRetry={() => refetch()} />
        ) : (
          <p role="status">{t.loading}</p>
        )}
      </div>
    </Panel>
  );
}
