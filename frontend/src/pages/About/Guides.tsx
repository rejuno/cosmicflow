// OS GUIAS, cada um com a sua constelação. Passar o mouse troca a foto; o botão abre o perfil
import Constellation from "../../components/agency/Constellation";
import Emphasis from "../../components/agency/Emphasis";
import { guidesIn, type Guide } from "../../content/guides";
import { photoUrl } from "../../content/photos";
import { ABOUT } from "../../content/texts/about";
import { COMMON } from "../../content/texts/common";
import { useSiteLanguage, useTexts } from "../../hooks/useSite";
import { useGuideProfile } from "../../hooks/useGuideProfile";

function GuideItem({ guide }: { guide: Guide }) {
  const t = useTexts(ABOUT).guides;
  const common = useTexts(COMMON);
  const profile = useGuideProfile(guide);
  return (
    <li className={`about-guide about-guide--${guide.look}`}>
      <div className={`about-guide__sky guide--${guide.look}`}>
        <Constellation lines={guide.constellation} />
        {[guide.photos.closed, guide.photos.open].map(({ file, width, height }, i) => (
          <img
            key={file}
            src={photoUrl(file)}
            alt={i ? "" : t.portrait(guide.name)}
            width={width}
            height={height}
            loading="lazy"
            // Sem a foto, fica a constelação que já está atrás
            onError={(event) => (event.currentTarget.style.visibility = "hidden")}
          />
        ))}
      </div>
      <h3>{guide.name}</h3>
      <p className="about-guide__role">
        {guide.role}, {guide.title}
      </p>
      <p>{guide.about}</p>
      <button type="button" className="btn" onClick={profile.open}>
        {common.guide.profile}
        <span className="sr-only">{t.profileOf(guide.name)}</span>
      </button>
      {profile.element}
    </li>
  );
}

export default function Guides() {
  const language = useSiteLanguage();
  const t = ABOUT[language].guides;
  return (
    <section id="guias" className="about-guides">
      <div className="wrap">
        <h2 className="section-title">
          <Emphasis text={t.title} />
        </h2>
        <ul className="about-guides__list" data-reveal-group>
          {guidesIn(language).map((guide) => (
            <GuideItem key={guide.id} guide={guide} />
          ))}
        </ul>
        <p className="about-credit">{t.credit}</p>
      </div>
    </section>
  );
}
