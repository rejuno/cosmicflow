/*
 * A HISTÓRIA DA PÁGINA SOBRE: a rolagem liga uma estrela à outra e escolhe a foto do capítulo.
 * Escreve só em atributos data- e na variável --p, porque as classes são do React.
 */
import { clamp, prefersReducedMotion } from "./motion";

export function startStory(root: HTMLElement): () => void {
  const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
  const stars = all("[data-star]");
  const chapters = all("[data-chapter]");
  const photos = all("[data-chapter-photo]");
  const still = prefersReducedMotion();
  let frame = 0;

  function update() {
    frame = 0;
    const { top, height } = root.getBoundingClientRect();
    const progress = height ? clamp((innerHeight * 0.55 - top) / height) : 0;
    const lit = still ? 1 : progress;
    root.style.setProperty("--p", lit.toFixed(4));
    for (const star of stars)
      star.toggleAttribute("data-lit", lit * 100 >= Number(star.dataset.star) - 0.5);
    const current = Math.min(chapters.length - 1, Math.floor(progress * chapters.length));
    for (const group of [chapters, photos])
      group.forEach((item, i) => item.toggleAttribute("data-active", i === current));
  }
  const ask = () => (frame ||= requestAnimationFrame(update));

  root.dataset.story = "on"; // só com a cena ligada os outros capítulos ficam apagados
  update();
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", ask);
  return () => {
    cancelAnimationFrame(frame);
    removeEventListener("scroll", ask);
    removeEventListener("resize", ask);
    delete root.dataset.story;
  };
}
