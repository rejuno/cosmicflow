/*
 * No computador, duas fileiras andando em sentidos opostos. Cada uma aparece duas vezes, para a volta
 * não ter emenda. No celular, a mesma lista vira um depoimento por vez (home.css).
 */
import { useEffect, useRef, useState } from "react";
import { TESTIMONIALS } from "../../content/testimonials";
import { HOME } from "../../content/texts/home";
import { useTexts } from "../../hooks/useSite";
import RisingWords from "../../components/agency/RisingWords";
import { prefersReducedMotion } from "../../scenes/motion";

function Row({ items, side }: { items: (typeof TESTIMONIALS)["pt"]; side: "left" | "right" }) {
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
  const t = useTexts(HOME).testimonials;
  const quotes = useTexts(TESTIMONIALS);
  const rows = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  // Só no celular a lista rola para o lado, e só então ela precisa receber o teclado
  const [scrolls, setScrolls] = useState(false);

  useEffect(() => {
    const check = () => setScrolls(innerWidth < 640);
    check();
    addEventListener("resize", check);
    return () => removeEventListener("resize", check);
  }, []);

  function show(i: number) {
    const el = rows.current!;
    el.scrollTo({
      left: i * el.clientWidth,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }

  return (
    <section className="quotes" aria-label={t.label}>
      <div className="comet" aria-hidden="true" />
      <div className="wrap">
        <h2 className="section-title rising-title">
          <RisingWords text={t.title} className="rise" />
        </h2>
      </div>
      <div
        ref={rows}
        className="quotes__rows"
        {...(scrolls && { tabIndex: 0, role: "group", "aria-label": t.label })}
        onScroll={({ currentTarget: el }) =>
          setCurrent(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
        }
      >
        <Row items={quotes.slice(0, 4)} side="left" />
        <Row items={quotes.slice(4)} side="right" />
      </div>
      <div className="quotes__nav">
        <button
          type="button"
          className="btn"
          aria-label={t.previous}
          disabled={current === 0}
          onClick={() => show(current - 1)}
        >
          <span aria-hidden="true">←</span>
        </button>
        <span aria-live="polite">{t.count(current + 1, quotes.length)}</span>
        <button
          type="button"
          className="btn"
          aria-label={t.next}
          disabled={current >= quotes.length - 1}
          onClick={() => show(current + 1)}
        >
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </section>
  );
}
