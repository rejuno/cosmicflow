import Emphasis from "../../components/agency/Emphasis";
import IncludedList from "../../components/agency/IncludedList";
import Photo from "../../components/agency/Photo";
import { findPhoto, photoUrl } from "../../content/photos";
import { COMMON } from "../../content/texts/common";
import { TOURS_PAGE } from "../../content/texts/tours";
import { useSiteLanguage } from "../../hooks/useSite";

export default function Included() {
  const language = useSiteLanguage();
  const photo = findPhoto("fogueira-serra", language);
  return (
    <section className="included">
      <div className="wrap included__grid" data-reveal-group>
        <figure>
          <Photo
            src={photoUrl(photo.file)}
            alt={photo.alt}
            loading="lazy"
            width={photo.width}
            height={photo.height}
          />
          <figcaption>
            {COMMON[language].photoBy} {photo.credit}
          </figcaption>
        </figure>
        <div>
          <h2 className="section-title">
            <Emphasis text={TOURS_PAGE[language].included} />
          </h2>
          <IncludedList />
        </div>
      </div>
    </section>
  );
}
