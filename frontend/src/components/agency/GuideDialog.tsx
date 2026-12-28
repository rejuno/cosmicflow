// O PERFIL COMPLETO DO GUIA, com as próximas noites em que ainda cabe alguém
import { useEffect, useId, useRef } from "react";
import type { Guide } from "../../content/guides";
import { photoUrl } from "../../content/photos";
import { COMMON } from "../../content/texts/common";
import { useNextNightsQuery } from "../../hooks/queries";
import { useFormat, useLinks, useTexts } from "../../hooks/useSite";
import Constellation from "./Constellation";
import Photo from "./Photo";
import Score from "./Score";
import SiteLink from "./SiteLink";
import SkillRadar from "./SkillRadar";
import "./guide-profile.css";

export default function GuideDialog({ guide, onClose }: { guide: Guide; onClose: () => void }) {
  const links = useLinks();
  const format = useFormat();
  const t = useTexts(COMMON);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  const { data: nights = [] } = useNextNightsQuery();
  const mine = nights.filter(({ guide: { name } }) => name === guide.name);
  const tours = [...new Set(mine.map(({ tour }) => tour.name))];
  const open = mine.filter(({ freeSeats }) => freeSeats > 0).slice(0, 3);
  const { file, width, height } = guide.photos.open;

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    title.current?.focus();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="guide-profile"
      aria-labelledby={titleId}
      // Esc: o navegador avisa, e quem fecha é a tela, para o foco voltar ao lugar
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="guide-profile__inside">
        <button
          type="button"
          className="guide-profile__close"
          aria-label={t.close}
          onClick={onClose}
        >
          <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
        <div className={`guide-profile__photo guide--${guide.look}`}>
          <Constellation lines={guide.constellation} />
          <Photo src={photoUrl(file)} alt="" width={width} height={height} />
        </div>
        <div className="guide-profile__text">
          <header>
            <h2 id={titleId} ref={title} tabIndex={-1}>
              {guide.name}
            </h2>
            <p>
              {guide.role}, <em>{guide.title}</em>
            </p>
          </header>
          <p>{guide.about}</p>
          <p>
            <b>{guide.extra.label}:</b> {guide.extra.text}
          </p>
          <SkillRadar skills={guide.skills} open />
          {tours.length > 0 && (
            <p>
              <b>{t.guide.leads}</b> {tours.join("; ")}.
            </p>
          )}
          {open.length > 0 && (
            <section>
              <h3>{t.guide.nextNights}</h3>
              <ul>
                {open.map(({ id, date, tour, sky }) => (
                  <li key={id}>
                    <SiteLink to={links.chooseNight(tour.slug, date)} onClick={onClose}>
                      <b>{format.shortDate(date)}</b>
                      <span>{tour.name}</span>
                      <Score sky={sky} />
                    </SiteLink>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </dialog>
  );
}
