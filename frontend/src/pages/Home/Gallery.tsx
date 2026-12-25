/* Galeria: só a foto da vez e a próxima são baixadas em tamanho grande. As miniaturas são arquivos pequenos. */
import { useEffect, useRef, useState } from "react";
import Photo from "../../components/agency/Photo";
import { GALLERY, photoUrl } from "../../content/photos";
import { prefersReducedMotion } from "../../scenes/motion";
import RisingWords from "../../components/agency/RisingWords";

export default function Gallery() {
  const [chosen, setChosen] = useState(0); // a que a pessoa pediu
  const [shown, setShown] = useState(0); // a que já baixou e está na tela
  const [leaving, setLeaving] = useState(-1);
  const [requested, setRequested] = useState(() => new Set([0]));
  const main = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const caption = GALLERY[chosen];

  function choose(index: number) {
    const next = (index + GALLERY.length) % GALLERY.length;
    if (next === chosen) return;
    setChosen(next);
    setRequested((before) => new Set(before).add(next).add((next + 1) % GALLERY.length));
    const thumb = strip.current?.children[next] as HTMLElement | undefined;
    if (thumb && strip.current) {
      const left =
        thumb.offsetLeft -
        strip.current.offsetLeft -
        (strip.current.clientWidth - thumb.offsetWidth) / 2;
      strip.current.scrollTo?.({ left, behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
  }

  // A troca espera a foto ficar pronta. Se a pessoa clicar em outra no caminho, só a última vale
  useEffect(() => {
    if (chosen === shown) return;
    const photo = main.current?.children[chosen] as HTMLImageElement | undefined;
    if (!photo) return;
    let active = true;
    function reveal() {
      if (!active) return;
      setLeaving(shown);
      setShown(chosen);
      if (prefersReducedMotion()) return;
      photo?.animate(
        [
          { clipPath: "inset(0 0 0 100%)", transform: "scale(1.08)" },
          { clipPath: "inset(0 0 0 0)", transform: "scale(1)" },
        ],
        { duration: 900, easing: "cubic-bezier(.22,1,.36,1)" },
      );
    }
    (photo.decode?.() ?? Promise.resolve()).then(reveal, reveal);
    return () => {
      active = false;
    };
  }, [chosen, shown]);

  return (
    <section className="gallery" aria-label="Galeria de fotos">
      <div className="gallery__text">
        <h2 className="section-title rising-title">
          <RisingWords text="Galeria de fotos" className="rise" />
        </h2>
        <p className="gallery__caption" aria-live="polite">
          <b>{caption.title}</b>
          <span className="muted text-sm">Foto: {caption.credit}</span>
        </p>
      </div>
      <div ref={main} className="gallery__main">
        {GALLERY.map(({ file, alt, width, height }, i) => (
          <Photo
            key={file}
            className={[
              // A da Lua é em pé, mas fica melhor preenchendo o quadro
              height > width && file !== "lua-cheia" ? "portrait" : "",
              i === shown ? "active" : i === leaving ? "leaving" : "",
            ].join(" ")}
            src={requested.has(i) ? photoUrl(file) : undefined}
            alt={alt}
            aria-hidden={i !== shown}
            loading={i === 0 ? "lazy" : undefined}
            width={width}
            height={height}
          />
        ))}
      </div>
      <div className="gallery__strip">
        <button
          type="button"
          className="btn btn--sm"
          aria-label="Foto anterior"
          onClick={() => choose(chosen - 1)}
        >
          ←
        </button>
        <button
          type="button"
          className="btn btn--sm"
          aria-label="Próxima foto"
          onClick={() => choose(chosen + 1)}
        >
          →
        </button>
        <div ref={strip} className="gallery__thumbs">
          {GALLERY.map(({ file, title }, i) => (
            <button
              key={file}
              type="button"
              aria-label={`Ver foto: ${title}`}
              aria-pressed={i === chosen}
              onClick={() => choose(i)}
            >
              <Photo src={photoUrl(file, "mini")} alt="" loading="lazy" width="150" height="100" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
