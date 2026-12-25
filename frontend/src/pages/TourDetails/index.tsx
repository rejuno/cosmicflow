/*
 * A PÁGINA DE UM PASSEIO: fotos, roteiro, ponto de encontro e a escolha da noite.
 * Os textos vão prontos no HTML. Preço, noites, guia e nota do céu são buscados no navegador.
 */
import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import Footer from "../../components/agency/Footer";
import IncludedList from "../../components/agency/IncludedList";
import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import TourCards from "../../components/agency/TourCards";
import { GUIDES } from "../../content/guides";
import { LINKS } from "../../content/links";
import { photoUrl } from "../../content/photos";
import { TOURS, type TourContent } from "../../content/tours";
import { useNextNightsQuery, useToursQuery } from "../../hooks/queries";
import { MAX_PEOPLE, suggestNight } from "../../lib/departures";
import { addMinutes, formatDuration, formatHour, formatPrice } from "../../lib/format";
import { agencyMeta } from "../../lib/meta";
import { prefersReducedMotion } from "../../scenes/motion";
import { startReveal } from "../../scenes/reveal";
import type { Night } from "../../services/types";
import Booking from "./Booking";
import Gallery from "./Gallery";
import "./tour-details.css";

const findTour = (slug?: string) => TOURS.find((tour) => tour.slug === slug);

export function meta({ params }: { params: { slug?: string } }) {
  const tour = findTour(params.slug);
  return agencyMeta({
    title: `${tour?.name ?? "Passeio não encontrado"} · Trilha Celeste`,
    description: tour
      ? `${tour.tagline} ${tour.duration} em ${tour.place.name}. Reserve agora e pague só no dia.`
      : "Veja os passeios para ver estrelas na Chapada dos Veadeiros.",
    image: tour?.cover ?? "via-lactea",
  });
}

function Details({ tour }: { tour: TourContent }) {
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
  const guide = GUIDES.find(({ name }) => name === selected?.guide.name);

  const unknown = loading ? <span aria-label="carregando">…</span> : "Consulte";
  const priceText = (
    <>
      <b className="price">{price === undefined ? unknown : formatPrice(price)}</b>
      {(price !== undefined || loading) && " por pessoa"}
    </>
  );

  return (
    <div ref={page}>
      <section className="tour-head">
        <div className="wrap">
          <SiteLink to={LINKS.tours} className="link">
            ← Todos os passeios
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
            onRetry={() => {
              nightsQuery.refetch();
              if (tours.isError) tours.refetch();
            }}
            onChoose={(change) => setChoice((current) => ({ ...current, ...change }))}
          />
          <div className="tour-text">
            <dl className="tour-facts">
              <div>
                <dt>Duração</dt>
                <dd>{tour.duration}</dd>
              </div>
              <div>
                <dt>Saída</dt>
                <dd>{selected ? formatHour(selected.startsAt) : unknown}</dd>
              </div>
              <div>
                <dt>Grupo</dt>
                <dd>{selected ? `Até ${selected.seats}` : unknown}</dd>
              </div>
              <div>
                <dt>Nível</dt>
                <dd>{tour.level}</dd>
              </div>
            </dl>
            <div>
              <h2>Como é a noite</h2>
              {tour.about.map((text) => (
                <p key={text}>{text}</p>
              ))}
              <p>
                <b>Ideal para:</b> {tour.idealFor[0].toLowerCase() + tour.idealFor.slice(1)}.
              </p>
            </div>
            <div>
              <h2>Roteiro</h2>
              <ol className="tour-schedule">
                {tour.schedule.map(({ after, title, text }) => (
                  <li key={title}>
                    <span className="tour-schedule__time">
                      {selected
                        ? formatHour(addMinutes(selected.startsAt, after))
                        : after
                          ? `+${formatDuration(after)}`
                          : "Início"}
                    </span>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <h2>O que está incluído</h2>
              <IncludedList />
            </div>
            <div className="tour-pair">
              <div>
                <h2>O que levar</h2>
                <p>{tour.bring}</p>
              </div>
              <div>
                <h2>Ponto de encontro</h2>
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
                  src={photoUrl(guide.face, "mini")}
                  alt=""
                  width="120"
                  height="120"
                  loading="lazy"
                />
                <div>
                  <h2>{guide.name} leva você</h2>
                  <p>{guide.about}</p>
                  <SiteLink to={LINKS.guides} className="btn">
                    Conhecer os guias
                  </SiteLink>
                </div>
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
                Escolher a noite
              </button>
            </p>
          </div>
        </div>
      </section>

      <TourCards
        title={
          <>
            Outros jeitos de <em>ver o céu</em>
          </>
        }
        tours={TOURS.filter(({ slug }) => slug !== tour.slug)}
      />
      <Footer />
    </div>
  );
}

function UnknownTour() {
  return (
    <>
      <section className="tour-unknown wrap">
        <h1 className="section-title">
          Este passeio <em>não existe</em>
        </h1>
        <p>O endereço pode estar errado, ou o passeio saiu da agenda.</p>
        <SiteLink to={LINKS.tours} className="btn btn--primary">
          Ver todos os passeios
        </SiteLink>
      </section>
      <Footer />
    </>
  );
}

export default function TourDetails() {
  const tour = findTour(useParams().slug);
  // A key faz a página de outro passeio começar do zero, sem herdar a noite escolhida
  return tour ? <Details key={tour.slug} tour={tour} /> : <UnknownTour />;
}
