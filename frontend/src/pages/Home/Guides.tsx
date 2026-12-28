/* Os guias: três colunas que abrem ao passar o mouse, tocar ou chegar com o teclado. */
import { useRef, useState } from "react";
import Constellation from "../../components/agency/Constellation";
import SiteLink from "../../components/agency/SiteLink";
import SkillRadar from "../../components/agency/SkillRadar";
import { guidesIn, type Guide } from "../../content/guides";
import { photoUrl } from "../../content/photos";
import { HOME } from "../../content/texts/home";
import { toursIn } from "../../content/tours";
import { useNextNightsQuery } from "../../hooks/queries";
import { useFormat, useLinks, useSiteLanguage } from "../../hooks/useSite";

type Card = { label: string; text: string; to: string; action: string };

function useCards(guide: Guide): Card[] {
  const language = useSiteLanguage();
  const t = HOME[language].guides;
  const links = useLinks();
  const format = useFormat();
  const { data: nights } = useNextNightsQuery();
  const tour = toursIn(language).find(({ slug }) => slug === guide.tour);
  const next = nights?.find((night) => night.guide.name === guide.name);
  const cards: Card[] = [];
  if (tour) {
    cards.push({
      label: t.leads,
      text: tour.name,
      to: links.tour(tour.slug),
      action: t.seeTour,
    });
  } else {
    cards.push({
      label: t.founded,
      text: t.story,
      to: links.about,
      action: t.seeStory,
    });
  }
  if (next) {
    cards.push({
      label: t.next,
      text: t.nextAt(format.day(next.date), format.time(next.startsAt)),
      to: links.chooseNight(next.tour.slug, next.date),
      action: t.book,
    });
  }
  cards.push({
    label: t.doubt,
    text: t.talkTo(guide.name.split(" ")[0]),
    to: links.contact,
    action: t.contact,
  });
  return cards;
}

function GuideColumn({
  guide,
  open,
  onChange,
}: {
  guide: Guide;
  open: boolean;
  onChange: (open: boolean) => void;
}) {
  const cards = useCards(guide);
  // Como o toque começou: o foco chega antes do clique e já teria aberto a coluna
  const press = useRef({ type: "", wasOpen: false });

  return (
    <article
      className={`guide guide--${guide.look} ${open ? "open" : ""}`}
      onPointerEnter={(event) => event.pointerType === "mouse" && onChange(true)}
      onPointerDownCapture={(event) => {
        press.current = { type: event.pointerType, wasOpen: open };
      }}
      onFocus={() => onChange(true)}
    >
      <Constellation lines={guide.constellation} />
      <div className="guide__person" aria-hidden="true">
        {[guide.photos.closed, guide.photos.open].map(({ file, width, height }, i) => (
          <img
            key={file}
            className={`guide__photo ${i ? "guide__photo--open" : ""}`}
            src={photoUrl(file)}
            alt=""
            width={width}
            height={height}
            loading="lazy"
            // Sem a foto, fica a constelação que já está atrás
            onError={(event) => (event.currentTarget.style.visibility = "hidden")}
          />
        ))}
      </div>
      <button
        type="button"
        className="guide__name"
        aria-expanded={open}
        aria-controls={`guide-${guide.id}`}
        onClick={({ detail }) => {
          const keyboard = detail === 0;
          if (keyboard) onChange(!open);
          else if (press.current.type !== "mouse") onChange(!press.current.wasOpen);
        }}
      >
        <small>{guide.name}</small>
        <b>{guide.title}</b>
        <span className="guide__style">{guide.style}</span>
      </button>
      <div className="guide__more" id={`guide-${guide.id}`} inert={!open}>
        <div className="guide__block guide__about">
          <p>{guide.about}</p>
          <p>
            <b>{guide.extra.label}:</b> {guide.extra.text}
          </p>
        </div>
        <div className="guide__block guide__skills">
          <SkillRadar skills={guide.skills} open={open} />
        </div>
        <div className="guide__block guide__list">
          {cards.map((card) => (
            <div key={card.label} className="guide__card">
              <div>
                <small>{card.label}</small>
                <b>{card.text}</b>
              </div>
              <SiteLink to={card.to} className="btn btn--sm guide__button">
                {card.action}
              </SiteLink>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}

export default function Guides() {
  const language = useSiteLanguage();
  const t = HOME[language].guides;
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section
      id="guias"
      className={`guides ${openId ? "has-open" : ""}`}
      aria-label={t.label}
      onPointerLeave={(event) => event.pointerType === "mouse" && setOpenId(null)}
    >
      <h2 className="sr-only">{t.title}</h2>
      {guidesIn(language).map((guide) => (
        <GuideColumn
          key={guide.id}
          guide={guide}
          open={guide.id === openId}
          onChange={(open) => setOpenId(open ? guide.id : null)}
        />
      ))}
    </section>
  );
}
