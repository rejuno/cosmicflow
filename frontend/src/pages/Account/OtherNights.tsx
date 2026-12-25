// RESERVE OUTRA NOITE: a fita de fotos com as noites em que a pessoa ainda não está
import { useRef } from "react";
import Photo from "../../components/agency/Photo";
import Score from "../../components/agency/Score";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { photoUrl } from "../../content/photos";
import { TOURS } from "../../content/tours";
import { EVERYTHING, findNights, sortBySky, type When } from "../../lib/departures";
import { formatHour, formatPrice, formatShortDate } from "../../lib/format";
import { prefersReducedMotion } from "../../scenes/motion";
import type { Night } from "../../services/types";
import Tabs from "./Tabs";

export type Filter = When | "day";
const FILTERS: { value: Filter; label: string }[] = [
  { value: "any", label: "Melhor céu" },
  { value: "week", label: "Esta semana" },
  { value: "weekend", label: "Fim de semana" },
];

type Props = {
  nights: Night[];
  today: string;
  day: string | null; // escolhido no calendário
  filter: Filter;
  onFilter: (filter: Filter) => void;
};

export default function OtherNights({ nights, today, day, filter, onFilter }: Props) {
  const strip = useRef<HTMLUListElement>(null);
  const list =
    filter === "day"
      ? nights.filter(({ date }) => date === day)
      : findNights(nights, { ...EVERYTHING, when: filter }, today);
  const shown = (filter === "any" ? sortBySky(list) : list).slice(0, 8);
  const scroll = (side: number) =>
    strip.current?.scrollBy({
      left: side * 250,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });

  return (
    <section className="nights-strip" aria-labelledby="nights-title" id="noites">
      <div className="card__head">
        <h2 id="nights-title">Reserve outra noite</h2>
        <Tabs
          label="Quais noites mostrar"
          options={day ? [...FILTERS, { value: "day", label: formatShortDate(day) }] : FILTERS}
          selected={filter}
          onSelect={onFilter}
        />
        <div className="arrows">
          <button type="button" aria-label="Noites anteriores" onClick={() => scroll(-1)}>
            ←
          </button>
          <button type="button" aria-label="Mais noites" onClick={() => scroll(1)}>
            →
          </button>
        </div>
      </div>
      {shown.length === 0 ? (
        <p className="empty">Nenhuma saída nova com vaga nesse período.</p>
      ) : (
        <ul ref={strip}>
          {shown.map(({ id, date, startsAt, tour, sky }, i) => {
            const photos = TOURS.find(({ slug }) => slug === tour.slug)?.gallery ?? ["ceu-parque"];
            return (
              <li key={id}>
                <SiteLink to={LINKS.chooseNight(tour.slug, date)}>
                  <Photo src={photoUrl(photos[i % photos.length])} alt="" loading="lazy" />
                  <span className="nights-strip__price">{formatPrice(tour.priceCents)}</span>
                  <span className="nights-strip__text">
                    <b>{tour.name}</b>
                    <small>
                      {formatShortDate(date)}, {formatHour(startsAt)}
                    </small>
                    <Score sky={sky} />
                  </span>
                </SiteLink>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
