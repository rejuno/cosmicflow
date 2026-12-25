/* Os lugares em tela cheia, um por vez. Trocar de lugar muda a "key", e a entrada (CSS) roda de novo. */
import { useState } from "react";
import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { findPhoto, photoUrl } from "../../content/photos";
import { PLACES, type PlaceContent } from "../../content/places";
import { TOURS } from "../../content/tours";
import { useSkyScoreQuery } from "../../hooks/queries";
import { formatScore } from "../../lib/format";

const coordinates = ({ tour }: PlaceContent) => TOURS.find(({ slug }) => slug === tour)!.place;

function PlaceText({ place }: { place: PlaceContent }) {
  const sky = useSkyScoreQuery(coordinates(place));
  return (
    <div className="places__text">
      <p>{place.text}</p>
      <dl>
        {place.facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label} (aprox.)</dt>
            <dd>{value}</dd>
          </div>
        ))}
        <div>
          <dt>Nota do céu hoje</dt>
          <dd>
            {typeof sky.data?.score === "number" ? (
              formatScore(sky.data.score)
            ) : sky.isPending ? (
              <span aria-label="carregando">…</span>
            ) : (
              "Sem nota"
            )}
          </dd>
        </div>
      </dl>
      <div className="actions">
        <SiteLink to={LINKS.chooseNight(place.tour)} className="btn btn--primary">
          Marcar uma data
        </SiteLink>
        <SiteLink to={LINKS.forecast} className="btn">
          Previsão do céu
        </SiteLink>
      </div>
    </div>
  );
}

export default function Places() {
  const [current, setCurrent] = useState(0);
  const place = PLACES[current];
  const go = (step: number) => setCurrent((current + step + PLACES.length) % PLACES.length);

  return (
    <section className="places" aria-label="Nossos destinos">
      <div className="places__photos" aria-hidden="true">
        {PLACES.map(({ photo }, i) => (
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
        <h2 className="sr-only">Nossos destinos</h2>
        <ol className="places__names">
          {PLACES.map(({ name }, i) => (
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
              aria-label="Destino anterior"
              onClick={() => go(-1)}
            >
              ←
            </button>
            <button
              type="button"
              className="btn btn--sm"
              aria-label="Próximo destino"
              onClick={() => go(1)}
            >
              →
            </button>
          </div>
          <div className="places__cards">
            {PLACES.map(({ name, photo }, i) => (
              <button
                key={name}
                type="button"
                className={i === current ? "active" : undefined}
                aria-label={`Ver ${name}`}
                onClick={() => setCurrent(i)}
              >
                <Photo src={photoUrl(photo)} alt="" loading="lazy" width="200" height="240" />
                <span>{name}</span>
              </button>
            ))}
          </div>
          <p className="places__credit">Foto: {findPhoto(place.photo).credit}</p>
        </div>
      </div>
    </section>
  );
}
