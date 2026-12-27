// A FOTO DA VIAGEM, com o essencial por cima: quando, onde, quantas pessoas e com quem
import type { ReactNode } from "react";
import { LineIcon } from "../../components/agency/icons";
import Photo from "../../components/agency/Photo";
import { findGuide } from "../../content/guides";
import { photoUrl } from "../../content/photos";
import { TOURS } from "../../content/tours";
import { useGuideProfile } from "../../hooks/useGuideProfile";
import { countdown, STATUS_NAMES } from "../../lib/bookings";
import {
  formatHour,
  formatPrice,
  formatShortDate,
  plural,
  todayInBrasilia,
} from "../../lib/format";
import type { Booking } from "../../services/types";

type Props = { booking: Booking; heading: "h1" | "h2"; children: ReactNode };

export default function TripCover({ booking, heading: Heading, children }: Props) {
  const { night, people, status, totalCents } = booking;
  const tour = TOURS.find(({ slug }) => slug === night.tour.slug);
  const guide = findGuide(night.guide.name);
  const profile = useGuideProfile(guide);
  const choosing = status === "choose_date"; // a noite que aparece na reserva foi cancelada
  const left = status === "cancelled" || choosing ? null : countdown(night.date, todayInBrasilia());

  return (
    <div className="cover">
      <Photo src={photoUrl(tour?.cover ?? "ceu-parque")} alt="" />
      <div className="cover__top">
        <p className="cover__marks">
          {left && <b className="cover__countdown">{left}</b>}
          <span className={`status status--${status}`}>{STATUS_NAMES[status]}</span>
        </p>
        <Heading>{night.tour.name}</Heading>
        <p>
          <em>{night.place.name}</em>
        </p>
      </div>
      <div className="cover__foot">
        {guide ? (
          <button
            type="button"
            className="cover__guide"
            aria-label={`Com ${guide.name}: ver perfil`}
            {...profile.hover}
            onClick={profile.open}
          >
            <Photo src={photoUrl(guide.face, "mini")} alt="" />
            <span>
              Com <b>{guide.name}</b>
            </span>
          </button>
        ) : (
          <p className="cover__guide">
            <span>
              Com <b>{night.guide.name}</b>
            </span>
          </p>
        )}
        {profile.element}
        <ul className="cover__facts">
          <li>
            <LineIcon name="date" />
            <span>
              {choosing ? (
                <b>Data a escolher</b>
              ) : (
                <>
                  <b>{formatShortDate(night.date)}</b>, às {formatHour(night.startsAt)}
                </>
              )}
            </span>
          </li>
          <li>
            <LineIcon name="place" />
            <span>{tour?.meeting.place ?? night.place.city}</span>
          </li>
          <li>
            <LineIcon name="people" />
            <span>
              <b>{plural(people, "pessoa", "pessoas")}</b>, {formatPrice(totalCents)}
              {status !== "cancelled" && " no dia"}
            </span>
          </li>
        </ul>
        <div className="actions">{children}</div>
      </div>
    </div>
  );
}
