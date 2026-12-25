import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { findPhoto, photoUrl } from "../../content/photos";

const PHOTO = findPhoto("amigos-luzes");

export default function GroupCall() {
  return (
    <section className="group-call">
      <Photo
        src={photoUrl(PHOTO.file)}
        alt=""
        loading="lazy"
        width={PHOTO.width}
        height={PHOTO.height}
      />
      <div className="wrap" data-reveal-group>
        <h2 className="section-title">
          Uma noite só <em>para o seu grupo</em>
        </h2>
        <p>
          Aniversário, pedido de casamento, escola ou empresa. Conte a ideia e a gente monta o
          passeio.
        </p>
        <SiteLink to={LINKS.contact} className="btn btn--primary">
          Falar com a agência
        </SiteLink>
      </div>
    </section>
  );
}
