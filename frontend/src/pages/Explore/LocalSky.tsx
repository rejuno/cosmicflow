import { useState } from "react";
import LoadError from "../../components/agency/LoadError";
import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import { photoUrl } from "../../content/photos";
import { placesIn } from "../../content/places";
import { EXPLORE } from "../../content/texts/explore";
import { HOME } from "../../content/texts/home";
import type { useSkyWeek } from "../../hooks/queries";
import { useFormat, useLinks, useSiteLanguage } from "../../hooks/useSite";
import { LEVEL_DOTS, LEVEL_PHRASES } from "../../lib/sky";
import Panel from "./Panel";
import StarMapDialog from "./StarMapDialog";

type Props = {
  week: ReturnType<typeof useSkyWeek>;
  chosen: number;
  onChoose: (place: number) => void;
};

export default function LocalSky({ week: { today, nights }, chosen, onChoose }: Props) {
  const language = useSiteLanguage();
  const t = EXPLORE[language].local;
  const sky = HOME[language].sky;
  const links = useLinks();
  const format = useFormat();
  const [open, setOpen] = useState(false);
  const places = placesIn(language);
  const place = places[chosen];
  const night = today.data;

  return (
    <Panel id="ceu-local" kind="explore-tall" icon="cloud" label={t.label}>
      <div className="explore-tall__image">
        <Photo key={place.photo} src={photoUrl(place.photo)} alt="" loading="lazy" />
      </div>
      <div className="explore-tall__text">
        {night ? (
          <>
            <h2>
              {night.score === null
                ? t.noScore(place.name)
                : t.score(format.score(night.score), place.name)}
            </h2>
            <p>
              {night.score === null
                ? (sky.neverDark ?? night.reason)
                : `${LEVEL_PHRASES[language][night.level]}.`}
            </p>
            <ul className="explore-bars" aria-label={t.week}>
              {nights.map((item, i) => {
                const day = i === 0 ? sky.todayShort : item ? format.weekday(item.date) : "…";
                const score = item?.score ?? null;
                return (
                  <li key={i}>
                    {item && item.score !== null && (
                      <i
                        className={LEVEL_DOTS[item.level]}
                        style={{ height: `${Math.max(8, item.score * 10)}%` }}
                        aria-hidden="true"
                      />
                    )}
                    <span aria-hidden="true">{day}</span>
                    <span className="sr-only">
                      {item ? sky.night(day, score === null ? null : format.score(score)) : day}
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        ) : today.isError && !today.isFetching ? (
          <LoadError message={t.failed} error={today.error} onRetry={() => today.refetch()} />
        ) : (
          <p role="status">{t.loading}</p>
        )}
        <div className="explore-choices" role="group" aria-label={t.choose}>
          {places.map(({ name }, i) => (
            <button
              key={name}
              type="button"
              aria-pressed={i === chosen}
              onClick={() => onChoose(i)}
            >
              {name}
            </button>
          ))}
        </div>
        <button type="button" className="explore-link" onClick={() => setOpen(true)}>
          {t.map} <span aria-hidden="true">→</span>
        </button>
        <SiteLink to={links.chooseNight(place.tour)} className="explore-link">
          {t.tour} <span aria-hidden="true">→</span>
        </SiteLink>
      </div>
      {open && <StarMapDialog place={place} onClose={() => setOpen(false)} />}
    </Panel>
  );
}
