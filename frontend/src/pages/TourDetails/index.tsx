/*
 * A PÁGINA DE UM PASSEIO: fotos, roteiro, ponto de encontro e a escolha da noite.
 * Os textos vão prontos no HTML. Preço, noites, guia e nota do céu são buscados no navegador.
 */
import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import Emphasis from "../../components/agency/Emphasis";
import Footer from "../../components/agency/Footer";
import IncludedList from "../../components/agency/IncludedList";
import Photo from "../../components/agency/Photo";
import Schedule from "../../components/agency/Schedule";
import SiteLink from "../../components/agency/SiteLink";
import TourCards from "../../components/agency/TourCards";
import { findGuide } from "../../content/guides";
import { photoUrl } from "../../content/photos";
import { COMMON } from "../../content/texts/common";
import { TOUR_PAGE } from "../../content/texts/tour";
import { toursIn, type TourContent } from "../../content/tours";
import { useNextNightsQuery, useToursQuery } from "../../hooks/queries";
import { useGuideProfile } from "../../hooks/useGuideProfile";
import { useFormat, useLinks, useSiteLanguage } from "../../hooks/useSite";
import { MAX_PEOPLE, suggestNight } from "../../lib/departures";
import { languageOf, type SiteLanguage } from "../../lib/language";
import { agencyMeta } from "../../lib/meta";
import { prefersReducedMotion } from "../../scenes/motion";
import { startReveal } from "../../scenes/reveal";
import type { Night } from "../../services/types";
import Booking from "./Booking";
import Gallery from "./Gallery";
import "./tour-details.css";

const findTour = (language: SiteLanguage, slug?: string) =>
  toursIn(language).find((tour) => tour.slug === slug);

type Address = { params: { slug?: string }; location: { pathname: string } };

export function meta({ params, location: { pathname } }: Address) {
  const language = languageOf(pathname);
  const t = TOUR_PAGE[language].meta;
  const tour = findTour(language, params.slug);
  return agencyMeta({
    title: `${tour?.name ?? t.unknown} · Trilha Celeste`,
    description: tour ? t.text(tour.tagline, tour.duration, tour.place.name) : t.unknownText,
    image: tour?.cover ?? "via-lactea",
    pathname: tour ? pathname : undefined,
  });
}

function Details({ tour }: { tour: TourContent }) {
  const language = useSiteLanguage();
  const t = TOUR_PAGE[language];
  const common = COMMON[language];
  const links = useLinks();
  const format = useFormat();
  const page = useRef<HTMLDivElement>(null);
  const booking = useRef<HTMLElement>(null);
  const [link] = useSearchParams();
  const [choice, setChoice] = useState<{ night?: string; people?: number }>({});
  const tours = useToursQuery();
  const nightsQuery = useNextNightsQuery();

  useEffect(() => startReveal(page.current!), []);

  const live = tours.data?.find(({ slug }) => slug === tour.slug);
  const nights = nightsQuery.data?.filter((night) => night.tour.slug === tour.slug) ?? [];
  const [first] = nights;
  const price = live?.priceCents ?? first?.tour.priceCents;
  const loading = tours.isPending || nightsQuery.isPending;

  // Vale a escolha da pessoa; depois, a do link; depois, a sugestão. Sempre dentro do que cabe
  const mostSeats = Math.max(1, ...nights.map(({ freeSeats }) => freeSeats));
  const wanted = choice.people ?? (Math.trunc(Number(link.get("pessoas"))) || 2);
  const people = Math.min(Math.max(1, wanted), MAX_PEOPLE, mostSeats);
  const fits = ({ freeSeats }: Night) => freeSeats >= people;
  const selected =
    nights.find((night) => night.id === choice.night && fits(night)) ??
    nights.find((night) => night.date === link.get("noite") && fits(night)) ??
    suggestNight(nights, people);
  const guide = findGuide(selected?.guide.name, language);
  const profile = useGuideProfile(guide);

  const unknown = loading ? <span aria-label={common.loading}>…</span> : common.ask;
  const priceText = (
    <>
      <b className="price">{price === undefined ? unknown : format.price(price)}</b>
      {(price !== undefined || loading) && ` ${common.perPerson}`}
    </>
  );

  return (
    <div ref={page}>
      <section className="tour-head">
        <div className="wrap">
          <SiteLink to={links.tours} className="link">
            {t.all}
          </SiteLink>
          <h1 className="section-title">{live?.name ?? tour.name}</h1>
          <p className="tour-head__text">{tour.tagline}</p>
          <Gallery files={tour.gallery} />
        </div>
      </section>

      <section className="tour-body">
        <div className="wrap tour-body__grid">
          <Booking
            ref={booking}
            slug={tour.slug}
            price={priceText}
            nights={nights}
            selected={selected}
            linked={link.get("noite")}
            people={people}
            maxPeople={Math.min(MAX_PEOPLE, mostSeats)}
            status={
              nightsQuery.data
                ? "ready"
                : nightsQuery.isError && !nightsQuery.isFetching
                  ? "error"
                  : "loading"
            }
            error={nightsQuery.error}
            onRetry={() => {
              nightsQuery.refetch();
              if (tours.isError) tours.refetch();
            }}
            onChoose={(change) => setChoice((current) => ({ ...current, ...change }))}
          />
          <div className="tour-text">
            <dl className="tour-facts">
              <div>
                <dt>{t.facts.duration}</dt>
                <dd>{tour.duration}</dd>
              </div>
              <div>
                <dt>{t.facts.starts}</dt>
                <dd>{selected ? format.hour(selected.startsAt) : unknown}</dd>
              </div>
              <div>
                <dt>{t.facts.group}</dt>
                <dd>{selected ? t.facts.upTo(selected.seats) : unknown}</dd>
              </div>
              <div>
                <dt>{t.facts.level}</dt>
                <dd>{tour.level}</dd>
              </div>
            </dl>
            <div>
              <h2>{t.night}</h2>
              {tour.about.map((text) => (
                <p key={text}>{text}</p>
              ))}
              <p>
                <b>{t.idealFor}</b> {tour.idealFor[0].toLowerCase() + tour.idealFor.slice(1)}.
              </p>
            </div>
            <div>
              <h2>{t.schedule}</h2>
              <Schedule items={tour.schedule} startsAt={selected?.startsAt} />
            </div>
            <div>
              <h2>{t.included}</h2>
              <IncludedList />
            </div>
            <div className="tour-pair">
              <div>
                <h2>{t.bring}</h2>
                <p>{tour.bring}</p>
              </div>
              <div>
                <h2>{t.meeting}</h2>
                <p>
                  <b>{tour.meeting.place}</b>
                  <br />
                  {tour.meeting.text}
                </p>
              </div>
            </div>
            {guide && (
              <div className="tour-guide">
                <Photo
                  {...profile.hover}
                  src={photoUrl(guide.face, "mini")}
                  alt=""
                  width="120"
                  height="120"
                  loading="lazy"
                />
                <div>
                  <h2>{t.guide(guide.name)}</h2>
                  <p>{guide.about}</p>
                  <button type="button" className="btn" {...profile.hover} onClick={profile.open}>
                    {common.guide.profile}
                  </button>
                </div>
                {profile.element}
              </div>
            )}
            {/* Só no celular: a caixa de reserva já ficou lá em cima */}
            <p className="tour-bar">
              <span>{priceText}</span>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() =>
                  booking.current?.scrollIntoView({
                    behavior: prefersReducedMotion() ? "auto" : "smooth",
                  })
                }
              >
                {t.chooseNight}
              </button>
            </p>
          </div>
        </div>
      </section>

      <TourCards
        title={<Emphasis text={t.others} />}
        tours={toursIn(language).filter(({ slug }) => slug !== tour.slug)}
      />
      <Footer />
    </div>
  );
}

function UnknownTour() {
  const t = TOUR_PAGE[useSiteLanguage()].unknown;
  const links = useLinks();
  return (
    <>
      <section className="tour-unknown wrap">
        <h1 className="section-title">
          <Emphasis text={t.title} />
        </h1>
        <p>{t.text}</p>
        <SiteLink to={links.tours} className="btn btn--primary">
          {t.all}
        </SiteLink>
      </section>
      <Footer />
    </>
  );
}

export default function TourDetails() {
  const tour = findTour(useSiteLanguage(), useParams().slug);
  // A key faz a página de outro passeio começar do zero, sem herdar a noite escolhida
  return tour ? <Details key={tour.slug} tour={tour} /> : <UnknownTour />;
}
