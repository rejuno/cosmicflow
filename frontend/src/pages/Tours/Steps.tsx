/* Da reserva até a noite: quatro estrelas ligadas por uma linha. */
import Emphasis from "../../components/agency/Emphasis";
import { TOURS_PAGE } from "../../content/texts/tours";
import { useTexts } from "../../hooks/useSite";

export default function Steps() {
  const { title, items } = useTexts(TOURS_PAGE).steps;
  return (
    <section className="booking-steps">
      <div className="wrap">
        <h2 className="section-title">
          <Emphasis text={title} />
        </h2>
        <ol data-reveal-group>
          {items.map(({ title, text }) => (
            <li key={title}>
              <i aria-hidden="true" />
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
