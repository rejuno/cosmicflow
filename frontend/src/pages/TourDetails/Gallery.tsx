import { useState } from "react";
import Photo from "../../components/agency/Photo";
import { findPhoto, photoUrl } from "../../content/photos";
import { COMMON } from "../../content/texts/common";
import { TOUR_PAGE } from "../../content/texts/tour";
import { useSiteLanguage } from "../../hooks/useSite";

export default function Gallery({ files }: { files: string[] }) {
  const language = useSiteLanguage();
  const t = TOUR_PAGE[language];
  // Só depois de um clique a foto entra com efeito: a primeira aparece na hora
  const [chosen, setChosen] = useState<string>();
  const photo = findPhoto(chosen ?? files[0], language);

  return (
    <div className="tour-gallery">
      <figure>
        <Photo
          key={photo.file}
          src={photoUrl(photo.file)}
          alt={photo.alt}
          className={chosen && "tour-gallery__enter"}
          width={photo.width}
          height={photo.height}
          fetchPriority="high"
        />
        <figcaption>
          {COMMON[language].photoBy} {photo.credit}
        </figcaption>
      </figure>
      <div role="group" aria-label={t.photos}>
        {files.map((file) => (
          <button
            key={file}
            type="button"
            aria-pressed={file === photo.file}
            aria-label={t.seePhoto(findPhoto(file, language).title)}
            onClick={() => setChosen(file)}
          >
            <Photo src={photoUrl(file, "mini")} alt="" width="150" height="140" />
          </button>
        ))}
      </div>
    </div>
  );
}
