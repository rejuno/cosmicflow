/* Os guias: três colunas que abrem ao passar o mouse, tocar ou chegar com o teclado. */
import { useRef, useState } from "react";
import SiteLink from "../../components/agency/SiteLink";
import { GUIDES, type Guide } from "../../content/guides";
import { LINKS } from "../../content/links";
import { photoUrl } from "../../content/photos";
import { TOURS } from "../../content/tours";
import { useNextNightsQuery } from "../../hooks/queries";
import { formatDay, formatTime } from "../../lib/format";
import SkillRadar from "./SkillRadar";

function Constellation({ lines }: { lines: Guide["constellation"] }) {
  // Uma estrela pode estar em duas linhas: desenha uma vez só
  const stars = new Map(lines.flatMap((line) => line.map((p, i) => [p.join(), { p, i }] as const)));
  return (
    <svg className="constellation" viewBox="0 0 100 100" aria-hidden="true">
      {lines.map((line, i) => (
        <polyline key={i} pathLength="1" points={line.map((p) => p.join(",")).join(" ")} />
      ))}
      {[...stars.values()].map(({ p: [x, y], i }) => (
        <g key={`${x},${y}`}>
          <circle className="constellation__halo" cx={x} cy={y} r={i % 3 ? 2.2 : 3.2} />
          <circle cx={x} cy={y} r={i % 3 ? 0.65 : 1} />
        </g>
      ))}
    </svg>
  );
}

type Card = { label: string; text: string; to: string; action: string };

function useCards(guide: Guide): Card[] {
  const { data: nights } = useNextNightsQuery();
  const tour = TOURS.find(({ slug }) => slug === guide.tour);
  const next = nights?.find((night) => night.guide.name === guide.name);
  const cards: Card[] = [];
  if (tour) {
    cards.push({
      label: "Passeio que guia",
      text: tour.name,
      to: LINKS.tour(tour.slug),
      action: "Ver o passeio",
    });
  } else {
    cards.push({
      label: "Fundação da agência",
      text: "Conheça a nossa história",
      to: LINKS.about,
      action: "Conhecer",
    });
  }
  if (next) {
    cards.push({
      label: "Próxima saída",
      text: `${formatDay(next.date)}, às ${formatTime(next.startsAt)}`,
      to: LINKS.chooseNight(next.tour.slug, next.date),
      action: "Reservar",
    });
  }
  cards.push({
    label: "Ficou com dúvida?",
    text: `Fale com ${guide.name.split(" ")[0]}`,
    to: LINKS.contact,
    action: "Entre em contato",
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
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section
      id="guias"
      className={`guides ${openId ? "has-open" : ""}`}
      aria-label="Guias"
      onPointerLeave={(event) => event.pointerType === "mouse" && setOpenId(null)}
    >
      <h2 className="sr-only">Quem vai com você</h2>
      {GUIDES.map((guide) => (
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
