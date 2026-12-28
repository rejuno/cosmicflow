/* Os lugares em tela cheia, um por vez. Trocar de lugar muda a "key", e a entrada (CSS) roda de novo. */
import { useState } from "react";
import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import { findPhoto, photoUrl } from "../../content/photos";
import { coordinatesOf, placesIn, type PlaceContent } from "../../content/places";
import { COMMON } from "../../content/texts/common";
import { TOURS_PAGE } from "../../content/texts/tours";
import { useSkyScoreQuery } from "../../hooks/queries";
import { useFormat, useLinks, useSiteLanguage } from "../../hooks/useSite";

function PlaceText({ place }: { place: PlaceContent }) {
  const language = useSiteLanguage();
  const t = TOURS_PAGE[language].places;
  const common = COMMON[language];
  const links = useLinks();
  const format = useFormat();
  const sky = useSkyScoreQuery(coordinatesOf(place));
  return (
    <div className="places__text">
      <p>{place.text}</p>
      <dl>
        {place.facts.map(([label, value]) => (
          <div key={label}>
            <dt>{t.about(label)}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <div>
          <dt>{common.scoreToday}</dt>
          <dd>
            {typeof sky.data?.score === "number" ? (
              format.score(sky.data.score)
            ) : sky.isPending ? (
              <span aria-label={common.loading}>…</span>
            ) : (
              common.noScore
            )}
          </dd>
        </div>
      </dl>
      <div className="actions">
        <SiteLink to={links.chooseNight(place.tour)} className="btn btn--primary">
          {common.pickDate}
        </SiteLink>
        <SiteLink to={links.forecast} className="btn">
          {common.forecast}
        </SiteLink>
      </div>
    </div>
  );
}

export default function Places() {
  const language = useSiteLanguage();
  const t = TOURS_PAGE[language].places;
  const places = placesIn(language);
  const [current, setCurrent] = useState(0);
  const place = places[current];
  const go = (step: number) => setCurrent((current + step + places.length) % places.length);

  return (
    <section className="places" aria-label={t.title}>
      <div className="places__photos" aria-hidden="true">
        {places.map(({ photo }, i) => (
          <Photo
            key={photo}
            src={photoUrl(photo)}
            className={i === current ? "active" : undefined}
            alt=""
            loading="lazy"
            width="960"
            height="640"
          />
        ))}
      </div>
      <div className="places__veil" aria-hidden="true" />
      <div className="wrap places__grid">
        <h2 className="sr-only">{t.title}</h2>
        <ol className="places__names">
          {places.map(({ name }, i) => (
            <li key={name}>
              <button
                type="button"
                aria-label={name}
                aria-current={i === current}
                onClick={() => setCurrent(i)}
              >
                {i === current
                  ? [...name].map((letter, n) => (
                      <span key={n} className={`letter step-${n}`}>
                        {letter}
                      </span>
                    ))
                  : name}
              </button>
            </li>
          ))}
        </ol>
        <PlaceText key={place.name} place={place} />
        <div className="places__side">
          <div className="places__arrows">
            <button
              type="button"
              className="btn btn--sm"
              aria-label={t.previous}
              onClick={() => go(-1)}
            >
              ←
            </button>
            <button type="button" className="btn btn--sm" aria-label={t.next} onClick={() => go(1)}>
              →
            </button>
          </div>
          <div className="places__cards">
            {places.map(({ name, photo }, i) => (
              <button
                key={name}
                type="button"
                className={i === current ? "active" : undefined}
                aria-label={t.see(name)}
                onClick={() => setCurrent(i)}
              >
                <Photo src={photoUrl(photo)} alt="" loading="lazy" width="200" height="240" />
                <span>{name}</span>
              </button>
            ))}
          </div>
          <p className="places__credit">
            {COMMON[language].photoBy} {findPhoto(place.photo, language).credit}
          </p>
        </div>
      </div>
    </section>
  );
}
