import { useState } from "react";
import Photo from "../../components/agency/Photo";
import { findPhoto, photoUrl } from "../../content/photos";

export default function Gallery({ files }: { files: string[] }) {
  // Só depois de um clique a foto entra com efeito: a primeira aparece na hora
  const [chosen, setChosen] = useState<string>();
  const photo = findPhoto(chosen ?? files[0]);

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
        <figcaption>Foto: {photo.credit}</figcaption>
      </figure>
      <div role="group" aria-label="Fotos do passeio">
        {files.map((file) => (
          <button
            key={file}
            type="button"
            aria-pressed={file === photo.file}
            aria-label={`Ver foto: ${findPhoto(file).title}`}
            onClick={() => setChosen(file)}
          >
            <Photo src={photoUrl(file, "mini")} alt="" width="150" height="140" />
          </button>
        ))}
      </div>
    </div>
  );
}
