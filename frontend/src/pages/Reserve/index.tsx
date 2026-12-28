/*
 * CONFIRMAR A RESERVA: o resumo da noite escolhida e o botão que reserva de verdade.
 * Quem não entrou vê o resumo do mesmo jeito, entra e volta para cá com a mesma escolha.
 */
import LoadError from "../../components/agency/LoadError";
import { useRef } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router";
import Footer from "../../components/agency/Footer";
import Photo from "../../components/agency/Photo";
import SiteLink from "../../components/agency/SiteLink";
import SubmitButton from "../../components/agency/SubmitButton";
import TripFacts from "../../components/agency/TripFacts";
import { LINKS } from "../../content/links";
import { photoUrl } from "../../content/photos";
import { TOURS } from "../../content/tours";
import { useBook, useBookingsQuery } from "../../hooks/bookings";
import { useNextNightsQuery } from "../../hooks/queries";
import { useEnterDemo, useMe } from "../../hooks/session";
import { useUrlParams } from "../../hooks/useUrlParams";
import { readChoice, withChoice, type BookingChoice } from "../../lib/bookingChoice";
import { sortBySky } from "../../lib/departures";
import { formatHour, formatLongDate, formatScore, plural } from "../../lib/format";
import { HAS_DEMO } from "../../lib/options";
import { agencyMeta } from "../../lib/meta";
import type { Night } from "../../services/types";
import "../../styles/access.css";
import "../../styles/trip.css";

export const meta = () =>
  agencyMeta({
    title: "Confirme a sua reserva · Trilha Celeste",
    description: "Confira a noite, o grupo e o valor. Você só paga no dia.",
    image: "via-lactea",
  });

function DemoCustomer({ label }: { label: string }) {
  const { mutate, isPending, error } = useEnterDemo();
  return (
    <>
      <button type="button" className="btn" disabled={isPending} onClick={() => mutate("customer")}>
        {isPending ? "Abrindo…" : label}
      </button>
      {error && (
        <p className="form__error" role="alert">
          {error.message}
        </p>
      )}
    </>
  );
}

function Guest({ choice }: { choice: BookingChoice }) {
  return (
    <div className="trip-action">
      <h2>Entre para reservar</h2>
      <p>A noite escolhida continua aqui quando você voltar.</p>
      <div className="actions">
        <SiteLink to={withChoice(LINKS.signIn, choice)} className="btn btn--primary">
          Entrar
        </SiteLink>
        <SiteLink to={withChoice(LINKS.signUp, choice)} className="btn">
          Criar conta
        </SiteLink>
      </div>
      {HAS_DEMO && (
        <>
          <p>Só quer conhecer? Reserve sem cadastro, com dados inventados.</p>
          <DemoCustomer label="Testar como cliente" />
        </>
      )}
    </div>
  );
}

// Outras noites do mesmo passeio em que o grupo cabe, da melhor nota para a menor
function OtherNights({ nights, choice }: { nights: Night[]; choice: BookingChoice }) {
  const others = sortBySky(
    nights.filter(
      ({ tour, date, freeSeats }) =>
        tour.slug === choice.tour && date !== choice.date && freeSeats >= choice.people,
    ),
  ).slice(0, 3);

  if (others.length === 0) {
    return (
      <SiteLink to={LINKS.tours} className="btn btn--primary">
        Ver outros passeios
      </SiteLink>
    );
  }
  return (
    <>
      <h3>Outras noites para {plural(choice.people, "pessoa", "pessoas")}</h3>
      <ul className="trip-others">
        {others.map(({ id, date, startsAt, sky }) => (
          <li key={id}>
            <SiteLink to={withChoice(LINKS.book, { ...choice, date })}>
              <b>{formatLongDate(date)}</b>
              <span>
                {formatHour(startsAt)}
                {sky.status === "available" && `, nota do céu ${formatScore(sky.score)}`}
              </span>
            </SiteLink>
          </li>
        ))}
      </ul>
    </>
  );
}

function Trip({ choice }: { choice: BookingChoice }) {
  const navigate = useNavigate();
  const { data: me, isPending: checkingMe, isError: meFailed } = useMe({ always: true });
  const { data: nights, error: nightsError, isError, isFetching, refetch } = useNextNightsQuery();
  const { mutate, isPending, isSuccess, error } = useBook(me);
  const { data: bookings } = useBookingsQuery(me);
  // A mesma tentativa usa sempre a mesma chave: se a resposta se perder, clicar de novo não duplica
  const attempt = useRef({ request: "", key: "" });
  const content = TOURS.find(({ slug }) => slug === choice.tour)!;

  if (!nights) {
    return isError && !isFetching ? (
      <div role="alert">
        <LoadError
          message="Não conseguimos buscar esta noite agora."
          error={nightsError}
          onRetry={() => refetch()}
        />
      </div>
    ) : (
      <p role="status">
        Buscando a noite… Se for a primeira visita do dia, pode levar até 1 minuto.
      </p>
    );
  }

  const { people } = choice;
  const night = nights.find(({ tour, date }) => tour.slug === choice.tour && date === choice.date);
  const booking = isPending || isSuccess; // enquanto troca de página, as vagas já mudaram
  const mine = !booking
    ? bookings?.find(({ status, night: { id } }) => status !== "cancelled" && id === night?.id)
    : undefined;
  const full = night && night.freeSeats < people && !booking;

  function confirm({ id: nightId, tour }: Night) {
    const seenPriceCents = tour.priceCents;
    const request = `${nightId}/${people}/${seenPriceCents}`;
    if (attempt.current.request !== request) {
      attempt.current = { request, key: crypto.randomUUID() };
    }
    mutate(
      { nightId, people, seenPriceCents, idempotencyKey: attempt.current.key },
      {
        onSuccess: ({ id }) =>
          navigate(LINKS.receipt(id), { replace: true, state: { isNew: true } }),
      },
    );
  }

  let action: ReactNode;
  if (mine) {
    action = (
      <div className="trip-action">
        <h2>Esta noite já é sua</h2>
        <p>Você reservou para {plural(mine.people, "pessoa", "pessoas")}.</p>
        <SiteLink to={LINKS.receipt(mine.id)} className="btn btn--primary">
          Ver comprovante
        </SiteLink>
      </div>
    );
  } else if (!night || full) {
    action = (
      <div className="trip-action">
        <div role="alert">
          <h2>{full ? "Não cabe mais o seu grupo" : "Esta noite não está mais aberta"}</h2>
          <p>
            {!full
              ? "Ela pode ter sido cancelada ou já ter começado."
              : night.freeSeats === 0
                ? "As últimas vagas acabaram de ser reservadas. Nada foi cobrado."
                : `${night.freeSeats === 1 ? "Resta" : "Restam"} só ${plural(night.freeSeats, "vaga", "vagas")} nesta noite.`}
          </p>
        </div>
        <OtherNights nights={nights} choice={choice} />
      </div>
    );
  } else if (checkingMe && !meFailed) {
    action = (
      <p className="trip-action" role="status">
        Conferindo a sua conta…
      </p>
    );
  } else if (!me) {
    action = <Guest choice={choice} />;
  } else if (me.role !== "customer") {
    action = (
      <div className="trip-action">
        <h2>Só clientes reservam</h2>
        <p>Você entrou como {me.role === "guide" ? "guia" : "dona"}.</p>
        {me.demoUntil && <DemoCustomer label="Continuar como cliente" />}
      </div>
    );
  } else {
    action = (
      <form
        className="trip-action form"
        method="post"
        onSubmit={(event) => {
          event.preventDefault();
          confirm(night);
        }}
      >
        <h2>Tudo certo, {me.name.split(" ")[0]}?</h2>
        <p>
          Você não paga nada agora: o pagamento é no dia, com o guia. Dá para cancelar até 48h
          antes.
        </p>
        {error && (
          <div className="form__error" role="alert">
            {error.message} <SiteLink to={LINKS.trips}>Ver minhas reservas</SiteLink>
          </div>
        )}
        <SubmitButton pending={booking} label="Confirmar reserva" waiting="Reservando…" />
      </form>
    );
  }

  return (
    <div className="trip-grid">
      <div className="trip-card">
        <Photo src={photoUrl(content.cover)} alt="" />
        <div>
          <h2>{night?.tour.name ?? content.name}</h2>
          {night ? (
            <TripFacts
              slug={choice.tour}
              date={night.date}
              startsAt={night.startsAt}
              guide={night.guide.name}
              people={people}
              unitPriceCents={night.tour.priceCents}
            />
          ) : (
            <p>{formatLongDate(choice.date)}</p>
          )}
        </div>
      </div>
      {action}
    </div>
  );
}

export default function Reserve() {
  const params = useUrlParams();
  const choice = params && readChoice(params);

  return (
    <>
      <section className="trip wrap">
        {choice && (
          <SiteLink
            to={LINKS.chooseNight(choice.tour, choice.date, choice.people)}
            className="link"
          >
            ← Mudar a noite ou o grupo
          </SiteLink>
        )}
        <h1 className="section-title">
          Confirme a sua <em>noite</em>
        </h1>
        {/* A key começa outra tentativa do zero quando a pessoa escolhe outra noite */}
        {choice && <Trip key={String(params)} choice={choice} />}
        {params && !choice && (
          <>
            <p>Escolha antes um passeio e uma data.</p>
            <SiteLink to={LINKS.tours} className="btn btn--primary">
              Ver os passeios
            </SiteLink>
          </>
        )}
      </section>
      <Footer />
    </>
  );
}
