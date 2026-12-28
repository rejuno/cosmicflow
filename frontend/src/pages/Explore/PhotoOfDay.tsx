import { useState } from "react";
import LoadError from "../../components/agency/LoadError";
import Photo from "../../components/agency/Photo";
import { photoUrl } from "../../content/photos";
import { EXPLORE } from "../../content/texts/explore";
import { useApodQuery } from "../../hooks/queries";
import { useFormat, useSiteLanguage } from "../../hooks/useSite";
import { addDays } from "../../lib/format";
import { FIRST_PHOTO } from "../../lib/moon";
import Panel, { Arrows } from "./Panel";
import PhotoDialog from "./PhotoDialog";

export default function PhotoOfDay() {
  const language = useSiteLanguage();
  const t = EXPLORE[language].photo;
  const format = useFormat();
  const [daysAgo, setDaysAgo] = useState(0);
  const [open, setOpen] = useState(false);

  // Os dias se contam a partir da foto mais nova: a NASA publica no horário de Nova York
  const newest = useApodQuery(language);
  const date = newest.data && daysAgo ? addDays(newest.data.date, -daysAgo) : undefined;
  const { data, error, isFetching, refetch } = useApodQuery(language, date);
  const isVideo = data?.media_type === "video";

  return (
    <Panel
      id="foto"
      kind="explore-photo"
      icon="photo"
      label={t.label}
      arrows={
        <Arrows
          labels={[t.previous, t.next]}
          disabled={[!newest.data || date === FIRST_PHOTO, daysAgo === 0]}
          onMove={(step) => setDaysAgo(daysAgo - step)}
        />
      }
    >
      <div className="explore-photo__image">
        {data && (
          <Photo
            key={data.date}
            src={isVideo || !data.url ? photoUrl("via-lactea-parque") : data.url}
            alt=""
            loading="lazy"
          />
        )}
      </div>
      <div className="explore-photo__text" aria-live="polite">
        {data ? (
          <>
            <h2>{data.title}</h2>
            <p>{data.explanation}</p>
          </>
        ) : error && !isFetching ? (
          <LoadError message={t.failed} error={error} onRetry={() => refetch()} />
        ) : (
          <p>{t.loading}</p>
        )}
      </div>
      <div className="explore-photo__foot">
        <span>{data && format.longDate(data.date)}</span>
        {data && (
          <button type="button" className="explore-link" onClick={() => setOpen(true)}>
            {isVideo ? t.openVideo : t.open} <span aria-hidden="true">→</span>
          </button>
        )}
      </div>
      {open && <PhotoDialog date={date} onClose={() => setOpen(false)} />}
    </Panel>
  );
}
