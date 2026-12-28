import Emphasis from "../../components/agency/Emphasis";
import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import { findPhoto, photoUrl } from "../../content/photos";
import { COMMON } from "../../content/texts/common";
import { TOURS_PAGE } from "../../content/texts/tours";
import { useLinks, useTexts } from "../../hooks/useSite";

const PHOTO = findPhoto("amigos-luzes");

export default function GroupCall() {
  const t = useTexts(TOURS_PAGE).group;
  const common = useTexts(COMMON);
  const links = useLinks();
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
          <Emphasis text={t.title} />
        </h2>
        <p>{t.text}</p>
        <SiteLink to={links.contact} className="btn btn--primary">
          {common.talk}
        </SiteLink>
      </div>
    </section>
  );
}
