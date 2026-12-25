/* Duas fileiras andando em sentidos opostos. Cada uma aparece duas vezes, para a volta não ter emenda. */
import { TESTIMONIALS } from "../../content/testimonials";
import RisingWords from "../../components/agency/RisingWords";

function Row({ items, side }: { items: typeof TESTIMONIALS; side: "left" | "right" }) {
  return (
    <div className={`row row--${side}`}>
      {[false, true].map((copy) => (
        <ul key={String(copy)} className="row__track" aria-hidden={copy || undefined}>
          {items.map(({ text, author }) => (
            <li key={author}>
              <figure className="quote">
                <blockquote>“{text}”</blockquote>
                <figcaption>{author}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

export default function Testimonials() {
  return (
    <section className="quotes" aria-label="Depoimentos">
      <div className="comet" aria-hidden="true" />
      <div className="wrap">
        <h2 className="section-title rising-title">
          <RisingWords text="Quem já olhou para cima" className="rise" />
        </h2>
      </div>
      <Row items={TESTIMONIALS.slice(0, 4)} side="left" />
      <Row items={TESTIMONIALS.slice(4)} side="right" />
    </section>
  );
}
