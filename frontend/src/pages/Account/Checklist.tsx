// ANTES DA VIAGEM: o que falta fazer. É calculado na hora, então nunca fica desatualizado
import { CheckIcon } from "../../components/agency/icons";
import SiteLink from "../../components/agency/SiteLink";
import { LINKS } from "../../content/links";
import { TOURS } from "../../content/tours";
import { usePacked } from "../../hooks/usePacked";
import { packingItems } from "../../lib/bookings";
import type { BookingDetail } from "../../services/types";

export default function Checklist({ booking }: { booking: BookingDetail }) {
  const { items: packed } = usePacked(booking.id);
  const tour = TOURS.find(({ slug }) => slug === booking.night.tour.slug);
  const items = tour ? packingItems(tour.bring) : [];
  const done = items.filter((item) => packed.includes(item)).length;

  const tasks = [
    booking.travelers.length === 0 && {
      title: booking.people > 1 ? "Dizer quem vai com você" : "Confirmar o nome de quem vai",
      text: "O guia recebe a lista antes do passeio",
    },
    !booking.emergencyContact && {
      title: "Informar um contato de emergência",
      text: "Vale para todas as suas viagens",
    },
    done < items.length && {
      title: "Separar o que levar",
      text: `${done} de ${items.length} itens`,
    },
  ].filter((task) => task !== false);

  return (
    <section className="card" aria-labelledby="checklist-title">
      <h2 id="checklist-title">Antes da viagem</h2>
      {tasks.length === 0 ? (
        <p className="checklist__done">
          <CheckIcon />
          Tudo pronto. Agora é só esperar a noite.
        </p>
      ) : (
        <ul className="checklist">
          {tasks.map(({ title, text }) => (
            <li key={title}>
              <SiteLink to={LINKS.trip(booking.id, "preparar")}>
                <i aria-hidden="true" />
                <span>
                  <b>{title}</b>
                  <small>{text}</small>
                </span>
                <span aria-hidden="true">→</span>
              </SiteLink>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
