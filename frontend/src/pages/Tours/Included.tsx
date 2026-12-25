import IncludedList from "../../components/agency/IncludedList";
import Photo from "../../components/agency/Photo";
import { findPhoto, photoUrl } from "../../content/photos";

const PHOTO = findPhoto("fogueira-serra");

export default function Included() {
  return (
    <section className="included">
      <div className="wrap included__grid" data-reveal-group>
        <figure>
          <Photo
            src={photoUrl(PHOTO.file)}
            alt={PHOTO.alt}
            loading="lazy"
            width={PHOTO.width}
            height={PHOTO.height}
          />
          <figcaption>Foto: {PHOTO.credit}</figcaption>
        </figure>
        <div>
          <h2 className="section-title">
            Tudo isso já está <em>no preço</em>
          </h2>
          <IncludedList />
        </div>
      </div>
    </section>
  );
}
