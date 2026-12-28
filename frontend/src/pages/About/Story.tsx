// NOSSA HISTÓRIA: cada capítulo é uma estrela, e a rolagem liga uma à outra (scenes/story.ts)
import { useEffect, useRef } from "react";
import Emphasis from "../../components/agency/Emphasis";
import Photo from "../../components/agency/Photo";
import { findPhoto, photoUrl } from "../../content/photos";
import { ABOUT } from "../../content/texts/about";
import { COMMON } from "../../content/texts/common";
import { useSiteLanguage } from "../../hooks/useSite";
import { startStory } from "../../scenes/story";

const PHOTOS = ["ceu-estrada", "fogueira-serra", "grupo-estrelas"];
// Em porcentagem da coluna. As mesmas posições estão em about.css: a CSP não aceita style no HTML
const STARS = [
  [62, 3],
  [28, 16.67],
  [74, 33],
  [60, 50],
  [16, 66],
  [46, 83.33],
  [70, 97],
];

const Line = () => (
  <svg viewBox="0 0 100 100" preserveAspectRatio="none">
    <polyline points={STARS.map((star) => star.join(",")).join(" ")} />
  </svg>
);

export default function Story() {
  const language = useSiteLanguage();
  const t = ABOUT[language].story;
  const grid = useRef<HTMLDivElement>(null);
  useEffect(() => startStory(grid.current!), []);

  return (
    <section className="about-story">
      <div className="wrap">
        <h2 className="section-title">
          <Emphasis text={t.title} />
        </h2>
        <div ref={grid} className="about-story__grid">
          <div className="about-story__photos" aria-hidden="true">
            <div className="about-story__stage">
              {PHOTOS.map((file) => {
                const { width, height } = findPhoto(file, language);
                return (
                  <Photo
                    key={file}
                    data-chapter-photo=""
                    src={photoUrl(file)}
                    alt=""
                    width={width}
                    height={height}
                    loading="lazy"
                  />
                );
              })}
            </div>
          </div>
          <div className="about-line" aria-hidden="true">
            <Line />
            <div className="about-line__lit">
              <Line />
            </div>
            {STARS.map(([, y]) => (
              <i key={y} data-star={y} />
            ))}
          </div>
          <ol className="about-chapters">
            {t.chapters.map(({ title, text }, i) => {
              const photo = findPhoto(PHOTOS[i], language);
              return (
                <li key={title} data-chapter="">
                  <Photo
                    src={photoUrl(photo.file)}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    loading="lazy"
                  />
                  <h3>{title}</h3>
                  <p>{text}</p>
                  <p className="about-credit">
                    {COMMON[language].photoBy} {photo.credit}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
