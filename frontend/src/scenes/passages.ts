/*
 * PASSAGENS: as animações entre as seções da página Início, sempre seguindo a rolagem.
 *  passeios -> guias:        as fotos abrem como na ocular, e as três colunas sobem em tempos diferentes
 *  guias -> depoimentos:     uma estrela cadente atravessa o céu, e as fileiras entram pelos lados
 *  depoimentos -> galeria:   a foto chega pequena e inclinada e cresce até o lugar
 * Com "menos movimento", nada disto roda e tudo já aparece no lugar.
 */
import { clamp, everyFrame, prefersReducedMotion, smooth } from "./motion";

// Chega rápido e assenta devagar
const settle = (x: number) => 1 - Math.pow(1 - clamp(x), 3);

export function startPassages(root: HTMLElement): () => void {
  if (prefersReducedMotion()) return () => {};
  const find = (selector: string) => root.querySelector<HTMLElement>(selector);
  const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];

  const showcaseStage = find(".showcase__stage");
  const showcaseTitle = find(".showcase__title");
  const guides = find(".guides");
  const quotes = find(".quotes");
  const comet = find(".comet");
  const [left, right] = [find(".row--left"), find(".row--right")];
  const gallery = find(".gallery");
  const photo = find(".gallery__main");
  if (!showcaseStage || !showcaseTitle || !guides || !quotes) return () => {};
  if (!comet || !left || !right || !gallery || !photo) return () => {};

  const columns = all(".guide");
  const thumbs = all(".gallery__thumbs button");
  const tours = all(".showcase__item").map((item) => ({
    item,
    photo: item.querySelector<HTMLElement>(".showcase__photo")!,
    open: 0,
  }));
  root.classList.add("has-passages");

  // Os títulos sobem palavra por palavra quando aparecem
  const arrivals = new IntersectionObserver(
    (entries) => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        target.classList.add("arrived");
        arrivals.unobserve(target);
      }
    },
    { threshold: 0.35 },
  );
  all(".rising-title").forEach((title) => arrivals.observe(title));

  // Um número que persegue o alvo: dá a sensação de peso
  const followed = new Map<string, number>();
  let before = performance.now();
  let previousScroll = scrollY;
  let speed = 0;

  const stopFrames = everyFrame((now) => {
    const elapsed = Math.min(0.25, (now - before) / 1000);
    const k = 1 - Math.pow(0.0015, elapsed);
    const screen = innerHeight;
    before = now;
    speed += (scrollY - previousScroll - speed) * 0.15;
    previousScroll = scrollY;
    function follow(name: string, target: number) {
      const from = followed.get(name) ?? target;
      const next = from + (target - from) * k;
      const value = Math.abs(target - next) < 0.0004 ? target : next;
      followed.set(name, value);
      return value;
    }

    // 1. As fotos dos passeios. No celular, o passeio some ao passar por baixo do telescópio
    const narrow = innerWidth < 900;
    const cutLine = narrow ? showcaseStage.getBoundingClientRect().bottom : 0;
    const cut = (el: HTMLElement) =>
      narrow ? `${Math.round(cutLine - el.getBoundingClientRect().top)}px` : "-200px";
    showcaseTitle.style.setProperty("--cut", cut(showcaseTitle));
    for (const tour of tours) {
      const box = tour.photo.getBoundingClientRect();
      if (box.top > screen * 1.2 || box.bottom < -screen) continue;
      const target = smooth(0, 1, (screen * 0.98 - box.top) / (screen * 0.62));
      tour.open += (target - tour.open) * 0.16;
      tour.photo.style.setProperty("--open", tour.open.toFixed(3));
      tour.item.style.setProperty("--cut", cut(tour.item));
    }

    // 2. As colunas dos guias
    const g = follow(
      "guides",
      clamp((screen - guides.getBoundingClientRect().top) / (screen * 0.95)),
    );
    columns.forEach((column, i) => {
      const at = settle((g - i * 0.1) / (1 - i * 0.1));
      column.style.transform = at >= 0.999 ? "" : `translateY(${(1 - at) * (22 + i * 24)}vh)`;
    });

    // 3. A estrela cadente e as fileiras
    const quotesBox = quotes.getBoundingClientRect();
    const q = follow("quotes", clamp((screen - quotesBox.top) / (screen * 1.1)));
    comet.style.opacity = q > 0.05 && q < 0.98 ? "1" : "0";
    comet.style.transform = `translate(${115 - 150 * q}vw, ${-12 + 62 * q}vh) rotate(-24deg)`;
    if (quotesBox.bottom > -100 && quotesBox.top < screen + 100) {
      const away = 1 - settle(q * 1.05);
      const lean = Math.max(-7, Math.min(7, speed * 0.12));
      left.style.transform = `translateX(${away * 60}vw) skewX(${-lean.toFixed(2)}deg)`;
      right.style.transform = `translateX(${-away * 60}vw) skewX(${lean.toFixed(2)}deg)`;
    }

    // 4. A foto da galeria cresce, e as miniaturas sobem
    const f = follow(
      "gallery",
      clamp((screen - gallery.getBoundingClientRect().top) / (screen * 0.9)),
    );
    const grown = settle(f);
    photo.style.transform =
      grown > 0.999
        ? ""
        : `translateY(${(1 - grown) * 18}vh) scale(${0.5 + 0.5 * grown}) rotate(${(1 - grown) * -9}deg)`;
    thumbs.forEach((thumb, i) => {
      const at = settle((f - 0.5 - Math.min(i, 5) * 0.05) / 0.25);
      thumb.style.transform =
        at > 0.999 ? "" : `translateY(${(1 - at) * 60}px) scale(${0.6 + 0.4 * at})`;
      thumb.style.opacity = String(at);
    });
  });

  return () => {
    stopFrames();
    arrivals.disconnect();
    root.classList.remove("has-passages");
  };
}
