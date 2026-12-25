import Photo from "../../components/agency/Photo";
import { findPhoto, photoUrl } from "../../content/photos";

const PHOTO = findPhoto("fogueira-serra");

const ITEMS = [
  {
    label: "Guia a noite toda",
    icon: "M12 4.3a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4ZM5 20c.4-4.2 3.2-6.5 7-6.5s6.6 2.3 7 6.5",
  },
  {
    label: "Telescópio de 10 polegadas",
    icon: "m4 12.5 11.5-6 2.2 4.2-11.5 6ZM15.5 6.5l2.6-1.3 2.2 4.2-2.6 1.3M11.5 13.5 8.5 20M11.5 13.5 15 20",
  },
  {
    label: "Chá e café quentes",
    icon: "M5 9h11v5.5a4.5 4.5 0 0 1-4.5 4.5h-2A4.5 4.5 0 0 1 5 14.5ZM16 10.5h1.5a2.3 2.3 0 0 1 0 4.6H16M8.5 3.5c-.8 1 .8 1.8 0 3M12.5 3.5c-.8 1 .8 1.8 0 3",
  },
  {
    label: "Foto do grupo sob as estrelas",
    icon: "M4 8h3.5L9 5.5h6L16.5 8H20v11H4ZM12 9.7a3.3 3.3 0 1 1 0 6.6 3.3 3.3 0 0 1 0-6.6Z",
  },
  {
    label: "Outra data sem custo se o céu fechar",
    icon: "M5 6h14v14H5zM5 10.5h14M9 3.5v4M15 3.5v4M9.5 15.3l1.8 1.7 3.4-3.5",
  },
];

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
          <ul className="included__items">
            {ITEMS.map(({ label, icon }) => (
              <li key={label}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={icon} />
                </svg>
                {label}
              </li>
            ))}
          </ul>
          <p className="included__not">
            <b>Não inclui:</b> Transporte até o ponto de encontro, jantar e hospedagem.
          </p>
        </div>
      </div>
    </section>
  );
}
